import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';
import { ArrowLeft, Edit, Trash2, User, Clock, Eye, Calendar } from 'lucide-react';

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

interface ArticleViewProps {
  article: Article;
  onBack: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function ArticleView({ article, onBack, onEdit, onDelete }: ArticleViewProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderMarkdown = (text: string) => {
    let html = text;

    // Headers
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold mt-6 mb-3">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-semibold mt-8 mb-4">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-8 mb-4">$1</h1>');

    // Bold and italic
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">$1</a>');

    // Images
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full h-auto rounded-lg shadow-md my-4" />');

    // Unordered lists
    html = html.replace(/^\- (.*$)/gim, '<li class="ml-4">$1</li>');
    html = html.replace(/(<li class="ml-4">.*<\/li>)/s, '<ul class="list-disc list-inside space-y-1 my-4">$1</ul>');

    // Ordered lists
    html = html.replace(/^\d+\. (.*$)/gim, '<li class="ml-4">$1</li>');
    html = html.replace(/(<li class="ml-4">.*<\/li>)/s, '<ol class="list-decimal list-inside space-y-1 my-4">$1</ol>');

    // Line breaks
    html = html.replace(/\n\n/g, '</p><p class="mb-4">');
    html = html.replace(/\n/g, '<br />');

    // Wrap in paragraphs
    html = '<p class="mb-4">' + html + '</p>';

    // Handle video tags
    html = html.replace(/<video([^>]*)>/g, '<video$1 class="max-w-full h-auto rounded-lg shadow-md my-4">');

    // Handle audio tags
    html = html.replace(/<audio([^>]*)>/g, '<audio$1 class="w-full my-4">');

    return html;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <Button variant="ghost" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Назад к статьям
            </Button>
            
            {(onEdit || onDelete) && (
              <div className="flex items-center space-x-2">
                {onEdit && (
                  <Button variant="outline" size="sm" onClick={onEdit}>
                    <Edit className="h-4 w-4 mr-2" />
                    Редактировать
                  </Button>
                )}
                {onDelete && (
                  <Button variant="outline" size="sm" onClick={onDelete}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Удалить
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-8">
            {/* Article header */}
            <div className="space-y-4 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Avatar>
                    <AvatarFallback>
                      {article.authorName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="font-medium">{article.authorName}</span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{formatDate(article.createdAt)}</span>
                      </div>
                      {article.updatedAt !== article.createdAt && (
                        <div className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>Обновлено {formatDate(article.updatedAt)}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-1">
                        <Eye className="h-4 w-4" />
                        <span>{article.viewCount} просмотров</span>
                      </div>
                    </div>
                  </div>
                </div>
                {article.category && (
                  <Badge variant="secondary" className="shrink-0">
                    {article.category}
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl font-bold text-gray-900 leading-tight">
                {article.title}
              </h1>

              {article.summary && (
                <p className="text-lg text-gray-600 leading-relaxed border-l-4 border-blue-500 pl-4 bg-blue-50 py-2 rounded-r">
                  {article.summary}
                </p>
              )}
            </div>

            {/* Article content */}
            <div className="prose prose-lg max-w-none">
              <div 
                className="article-content space-y-4 text-gray-800 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(article.content) }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <style jsx>{`
        .article-content h1,
        .article-content h2,
        .article-content h3 {
          color: #1f2937;
          line-height: 1.3;
        }
        
        .article-content p {
          line-height: 1.7;
        }
        
        .article-content img {
          margin: 1.5rem auto;
          display: block;
        }
        
        .article-content video,
        .article-content audio {
          margin: 1.5rem auto;
          display: block;
        }
        
        .article-content ul,
        .article-content ol {
          padding-left: 1.5rem;
        }
        
        .article-content li {
          margin: 0.5rem 0;
        }
        
        .article-content a {
          color: #2563eb;
          text-decoration: none;
        }
        
        .article-content a:hover {
          text-decoration: underline;
        }
        
        .article-content strong {
          color: #1f2937;
        }
        
        .article-content blockquote {
          border-left: 4px solid #e5e7eb;
          padding-left: 1rem;
          margin: 1.5rem 0;
          font-style: italic;
          color: #6b7280;
        }
        
        .article-content code {
          background-color: #f3f4f6;
          padding: 0.125rem 0.25rem;
          border-radius: 0.25rem;
          font-family: ui-monospace, SFMono-Regular, "SF Mono", monospace;
          font-size: 0.875em;
        }
        
        .article-content pre {
          background-color: #f3f4f6;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          margin: 1.5rem 0;
        }
        
        .article-content pre code {
          background-color: transparent;
          padding: 0;
        }
      `}</style>
    </div>
  );
}