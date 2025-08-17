import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/middleware'
import * as kv from './kv_store.tsx';
import { createClient } from 'npm:@supabase/supabase-js';

const app = new Hono()

app.use('*', cors({
  origin: '*',
  credentials: true,
}))

app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// Create buckets on startup for media files
const bucketName = 'make-d51d5733-encyclopedia-media';
const initializeStorage = async () => {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    if (!bucketExists) {
      const { error } = await supabase.storage.createBucket(bucketName, {
        public: false,
        allowedMimeTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
      });
      if (error) {
        console.log('Error creating bucket:', error);
      } else {
        console.log('Created media bucket successfully');
      }
    }
  } catch (error) {
    console.log('Error initializing storage:', error);
  }
}

initializeStorage();

// Signup route
app.post('/make-server-d51d5733/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });
    
    if (error) {
      console.log('Signup error:', error);
      return c.json({ error: error.message }, 400);
    }
    
    return c.json({ user: data.user });
  } catch (error) {
    console.log('Signup error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Create article
app.post('/make-server-d51d5733/articles', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      console.log('Authorization error while creating article:', authError);
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { title, content, summary, category } = await c.req.json();
    const articleId = crypto.randomUUID();
    
    const article = {
      id: articleId,
      title,
      content,
      summary,
      category,
      authorId: user.id,
      authorName: user.user_metadata?.name || user.email,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      viewCount: 0
    };
    
    await kv.set(`article:${articleId}`, article);
    await kv.set(`user_article:${user.id}:${articleId}`, { articleId, createdAt: article.createdAt });
    
    return c.json({ article });
  } catch (error) {
    console.log('Error creating article:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get all articles
app.get('/make-server-d51d5733/articles', async (c) => {
  try {
    const search = c.req.query('search') || '';
    const category = c.req.query('category') || '';
    
    const articles = await kv.getByPrefix('article:');
    let filteredArticles = articles.map(item => item.value);
    
    if (search) {
      filteredArticles = filteredArticles.filter(article => 
        article.title.toLowerCase().includes(search.toLowerCase()) ||
        article.summary?.toLowerCase().includes(search.toLowerCase()) ||
        article.content.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    if (category) {
      filteredArticles = filteredArticles.filter(article => 
        article.category?.toLowerCase() === category.toLowerCase()
      );
    }
    
    // Sort by creation date, newest first
    filteredArticles.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return c.json({ articles: filteredArticles });
  } catch (error) {
    console.log('Error fetching articles:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get single article
app.get('/make-server-d51d5733/articles/:id', async (c) => {
  try {
    const articleId = c.req.param('id');
    const article = await kv.get(`article:${articleId}`);
    
    if (!article) {
      return c.json({ error: 'Article not found' }, 404);
    }
    
    // Increment view count
    article.viewCount = (article.viewCount || 0) + 1;
    await kv.set(`article:${articleId}`, article);
    
    return c.json({ article });
  } catch (error) {
    console.log('Error fetching article:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Update article
app.put('/make-server-d51d5733/articles/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      console.log('Authorization error while updating article:', authError);
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const articleId = c.req.param('id');
    const existingArticle = await kv.get(`article:${articleId}`);
    
    if (!existingArticle) {
      return c.json({ error: 'Article not found' }, 404);
    }
    
    if (existingArticle.authorId !== user.id) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    
    const { title, content, summary, category } = await c.req.json();
    
    const updatedArticle = {
      ...existingArticle,
      title,
      content,
      summary,
      category,
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(`article:${articleId}`, updatedArticle);
    
    return c.json({ article: updatedArticle });
  } catch (error) {
    console.log('Error updating article:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Delete article
app.delete('/make-server-d51d5733/articles/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      console.log('Authorization error while deleting article:', authError);
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const articleId = c.req.param('id');
    const existingArticle = await kv.get(`article:${articleId}`);
    
    if (!existingArticle) {
      return c.json({ error: 'Article not found' }, 404);
    }
    
    if (existingArticle.authorId !== user.id) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    
    await kv.del(`article:${articleId}`);
    await kv.del(`user_article:${user.id}:${articleId}`);
    
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting article:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Upload media file
app.post('/make-server-d51d5733/upload', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      console.log('Authorization error while uploading file:', authError);
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file);
    
    if (error) {
      console.log('Error uploading file:', error);
      return c.json({ error: 'Upload failed' }, 500);
    }
    
    // Get signed URL for the uploaded file
    const { data: signedUrlData, error: urlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry
    
    if (urlError) {
      console.log('Error creating signed URL:', urlError);
      return c.json({ error: 'Failed to create file URL' }, 500);
    }
    
    return c.json({ 
      fileName,
      url: signedUrlData.signedUrl,
      originalName: file.name,
      size: file.size,
      type: file.type
    });
  } catch (error) {
    console.log('Error in upload handler:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get user's articles
app.get('/make-server-d51d5733/user/articles', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      console.log('Authorization error while fetching user articles:', authError);
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userArticles = await kv.getByPrefix(`user_article:${user.id}:`);
    const articleIds = userArticles.map(item => item.value.articleId);
    
    const articles = [];
    for (const articleId of articleIds) {
      const article = await kv.get(`article:${articleId}`);
      if (article) {
        articles.push(article);
      }
    }
    
    // Sort by creation date, newest first
    articles.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return c.json({ articles });
  } catch (error) {
    console.log('Error fetching user articles:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get categories
app.get('/make-server-d51d5733/categories', async (c) => {
  try {
    const articles = await kv.getByPrefix('article:');
    const categories = new Set();
    
    articles.forEach(item => {
      if (item.value.category) {
        categories.add(item.value.category);
      }
    });
    
    return c.json({ categories: Array.from(categories).sort() });
  } catch (error) {
    console.log('Error fetching categories:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

Deno.serve(app.fetch)