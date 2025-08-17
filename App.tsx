import React, { useState, useEffect } from 'react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Badge } from './components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar';
import { Toaster } from './components/ui/sonner';
import { Search, Plus, User, LogOut, Book, Edit, Trash2, Eye, Clock } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { ArticleEditor } from './components/ArticleEditor';
import { ArticleView } from './components/ArticleView';
import { AuthForm } from './components/AuthForm';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from './utils/supabase/info';

const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

interface User {
  id: string;
  email: string;
  name?: string;
}

interface Article {
  id: string;
  title: string;
  content: string;
  summary?: string;
  category?: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  viewCount: number;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [userArticles, setUserArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeTab, setActiveTab] = useState('browse');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchArticles();
      fetchCategories();
      fetchUserArticles();
    }
  }, [user, searchQuery, selectedCategory]);

  const checkUser = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (session && !error) {
        setUser({
          id: session.user.id,
          email: session.user.email!,
          name: session.user.user_metadata?.name
        });
        setAccessToken(session.access_token);
      }
    } catch (error) {
      console.error('Error checking user session:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticles = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (selectedCategory) params.append('category', selectedCategory);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/articles?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setArticles(data.articles);
      }
    } catch (error) {
      console.error('Error fetching articles:', error);
    }
  };

  const fetchUserArticles = async () => {
    if (!accessToken) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/user/articles`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setUserArticles(data.articles);
      }
    } catch (error) {
      console.error('Error fetching user articles:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/categories`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCategories(data.categories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setAccessToken(null);
      setArticles([]);
      setUserArticles([]);
      setActiveTab('browse');
    } catch (error) {
      console.error('Error signing out:', error);
      toast.error('Ошибка при выходе из системы');
    }
  };

  const handleArticleCreated = (article: Article) => {
    setArticles(prev => [article, ...prev]);
    setUserArticles(prev => [article, ...prev]);
    setIsEditorOpen(false);
    setEditingArticle(null);
    toast.success('Статья успешно создана!');
  };

  const handleArticleUpdated = (article: Article) => {
    setArticles(prev => prev.map(a => a.id === article.id ? article : a));
    setUserArticles(prev => prev.map(a => a.id === article.id ? article : a));
    setIsEditorOpen(false);
    setEditingArticle(null);
    setSelectedArticle(article);
    toast.success('Статья успешно обновлена!');
  };

  const handleDeleteArticle = async (articleId: string) => {
    if (!accessToken) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/articles/${articleId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        setArticles(prev => prev.filter(a => a.id !== articleId));
        setUserArticles(prev => prev.filter(a => a.id !== articleId));
        if (selectedArticle?.id === articleId) {
          setSelectedArticle(null);
        }
        toast.success('Статья успешно удалена!');
      } else {
        toast.error('Ошибка при удалении статьи');
      }
    } catch (error) {
      console.error('Error deleting article:', error);
      toast.error('Ошибка при удалении статьи');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Auth state listener
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setUser({
          id: session.user.id,
          email: session.user.email!,
          name: session.user.user_metadata?.name
        });
        setAccessToken(session.access_token);
        toast.success('Успешный вход в систему');
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setAccessToken(null);
        setArticles([]);
        setUserArticles([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onUserAuthenticated={checkUser} />;
  }

  if (selectedArticle) {
    return (
      <ArticleView
        article={selectedArticle}
        onBack={() => setSelectedArticle(null)}
        onEdit={user.id === selectedArticle.authorId ? () => {
          setEditingArticle(selectedArticle);
          setIsEditorOpen(true);
        } : undefined}
        onDelete={user.id === selectedArticle.authorId ? () => handleDeleteArticle(selectedArticle.id) : undefined}
      />
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-4">
                <Book className="h-8 w-8 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">Энциклопедия</h1>
              </div>
              
              <div className="flex items-center space-x-4">
                <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setEditingArticle(null)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Создать статью
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {editingArticle ? 'Редактировать статью' : 'Создать новую статью'}
                      </DialogTitle>
                    </DialogHeader>
                    <ArticleEditor
                      article={editingArticle}
                      onArticleCreated={handleArticleCreated}
                      onArticleUpdated={handleArticleUpdated}
                      onCancel={() => {
                        setIsEditorOpen(false);
                        setEditingArticle(null);
                      }}
                      accessToken={accessToken!}
                    />
                  </DialogContent>
                </Dialog>
                
                <div className="flex items-center space-x-2">
                  <Avatar>
                    <AvatarFallback>
                      {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">{user.name || user.email}</span>
                  <Button variant="ghost" size="sm" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 max-w-md">
              <TabsTrigger value="browse">Просмотр статей</TabsTrigger>
              <TabsTrigger value="my-articles">Мои статьи</TabsTrigger>
            </TabsList>

            <TabsContent value="browse" className="space-y-6">
              {/* Search and filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Поиск статей..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Все категории" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Все категории</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Articles grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {articles.map((article) => (
                  <Card key={article.id} className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setSelectedArticle(article)}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <CardTitle className="line-clamp-2">{article.title}</CardTitle>
                        {article.category && (
                          <Badge variant="secondary" className="ml-2 shrink-0">
                            {article.category}
                          </Badge>
                        )}
                      </div>
                      {article.summary && (
                        <CardDescription className="line-clamp-3">
                          {article.summary}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <User className="h-4 w-4" />
                          <span>{article.authorName}</span>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-1">
                            <Eye className="h-4 w-4" />
                            <span>{article.viewCount}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-4 w-4" />
                            <span>{formatDate(article.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {articles.length === 0 && (
                <div className="text-center py-12">
                  <Book className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">
                    {searchQuery || selectedCategory ? 'Статьи не найдены' : 'Пока нет статей'}
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="my-articles" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userArticles.map((article) => (
                  <Card key={article.id} className="group">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <CardTitle className="line-clamp-2 cursor-pointer" onClick={() => setSelectedArticle(article)}>
                          {article.title}
                        </CardTitle>
                        <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingArticle(article);
                              setIsEditorOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteArticle(article.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {article.summary && (
                        <CardDescription className="line-clamp-3 cursor-pointer" onClick={() => setSelectedArticle(article)}>
                          {article.summary}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center text-sm text-gray-500">
                        {article.category && (
                          <Badge variant="secondary">{article.category}</Badge>
                        )}
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-1">
                            <Eye className="h-4 w-4" />
                            <span>{article.viewCount}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-4 w-4" />
                            <span>{formatDate(article.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {userArticles.length === 0 && (
                <div className="text-center py-12">
                  <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">У вас пока нет статей</p>
                  <Button onClick={() => setIsEditorOpen(true)}>
                    Создать первую статью
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Toaster />
    </>
  );
}