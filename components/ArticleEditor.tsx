import React, { useState, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Upload, X, Image, Video, Music, FileText, Link, Bold, Italic, List, ListOrdered } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId } from '../utils/supabase/info';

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

interface MediaFile {
  fileName: string;
  url: string;
  originalName: string;
  size: number;
  type: string;
}

interface ArticleEditorProps {
  article?: Article | null;
  onArticleCreated: (article: Article) => void;
  onArticleUpdated: (article: Article) => void;
  onCancel: () => void;
  accessToken: string;
}

export function ArticleEditor({ article, onArticleCreated, onArticleUpdated, onCancel, accessToken }: ArticleEditorProps) {
  const [title, setTitle] = useState(article?.title || '');
  const [content, setContent] = useState(article?.content || '');
  const [summary, setSummary] = useState(article?.summary || '');
  const [category, setCategory] = useState(article?.category || '');
  const [loading, setLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<MediaFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/upload`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
            },
            body: formData,
          }
        );

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();
        return data;
      } catch (error) {
        console.error('Error uploading file:', error);
        toast.error(`Ошибка загрузки файла ${file.name}`);
        return null;
      }
    });

    const results = await Promise.all(uploadPromises);
    const successfulUploads = results.filter(result => result !== null);
    
    setUploadedFiles(prev => [...prev, ...successfulUploads]);
    setIsUploading(false);

    if (successfulUploads.length > 0) {
      toast.success(`Загружено файлов: ${successfulUploads.length}`);
    }
  };

  const insertMediaIntoContent = (mediaFile: MediaFile) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const isImage = mediaFile.type.startsWith('image/');
    const isVideo = mediaFile.type.startsWith('video/');
    const isAudio = mediaFile.type.startsWith('audio/');

    let mediaTag = '';
    if (isImage) {
      mediaTag = `![${mediaFile.originalName}](${mediaFile.url})\n\n`;
    } else if (isVideo) {
      mediaTag = `<video controls src="${mediaFile.url}" alt="${mediaFile.originalName}"></video>\n\n`;
    } else if (isAudio) {
      mediaTag = `<audio controls src="${mediaFile.url}"></audio>\n*${mediaFile.originalName}*\n\n`;
    } else {
      mediaTag = `[📎 ${mediaFile.originalName}](${mediaFile.url})\n\n`;
    }

    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const newContent = content.substring(0, startPos) + mediaTag + content.substring(endPos);
    
    setContent(newContent);
    
    // Set cursor position after inserted text
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(startPos + mediaTag.length, startPos + mediaTag.length);
    }, 0);
  };

  const insertFormatting = (format: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const selectedText = content.substring(startPos, endPos);

    let formattedText = '';
    switch (format) {
      case 'bold':
        formattedText = `**${selectedText || 'жирный текст'}**`;
        break;
      case 'italic':
        formattedText = `*${selectedText || 'курсив'}*`;
        break;
      case 'link':
        formattedText = `[${selectedText || 'текст ссылки'}](url)`;
        break;
      case 'ul':
        formattedText = selectedText ? selectedText.split('\n').map(line => `- ${line}`).join('\n') : '- элемент списка';
        break;
      case 'ol':
        formattedText = selectedText ? selectedText.split('\n').map((line, i) => `${i + 1}. ${line}`).join('\n') : '1. элемент списка';
        break;
      default:
        return;
    }

    const newContent = content.substring(0, startPos) + formattedText + content.substring(endPos);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const newPos = startPos + formattedText.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      toast.error('Пожалуйста, заполните название и содержание статьи');
      return;
    }

    setLoading(true);

    try {
      const articleData = {
        title: title.trim(),
        content: content.trim(),
        summary: summary.trim() || undefined,
        category: category.trim() || undefined,
      };

      const url = article 
        ? `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/articles/${article.id}`
        : `https://${projectId}.supabase.co/functions/v1/make-server-d51d5733/articles`;

      const response = await fetch(url, {
        method: article ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(articleData),
      });

      if (response.ok) {
        const data = await response.json();
        if (article) {
          onArticleUpdated(data.article);
        } else {
          onArticleCreated(data.article);
        }
      } else {
        const errorData = await response.json();
        toast.error(`Ошибка: ${errorData.error}`);
      }
    } catch (error) {
      console.error('Error saving article:', error);
      toast.error('Ошибка при сохранении статьи');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (type.startsWith('video/')) return <Video className="h-4 w-4" />;
    if (type.startsWith('audio/')) return <Music className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Название статьи *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Введите название статьи..."
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Категория</Label>
          <Input
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Например: Наука, История, Технологии..."
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="summary">Краткое описание</Label>
        <Textarea
          id="summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Краткое описание статьи (будет показано в списке статей)..."
          rows={3}
        />
      </div>

      {/* File upload */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <Label>Медиафайлы</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              <Upload className="h-4 w-4 mr-2" />
              {isUploading ? 'Загрузка...' : 'Загрузить файлы'}
            </Button>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
            className="hidden"
          />

          {uploadedFiles.length > 0 && (
            <div className="space-y-2">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="flex items-center space-x-2">
                    {getFileIcon(file.type)}
                    <div>
                      <p className="text-sm font-medium">{file.originalName}</p>
                      <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => insertMediaIntoContent(file)}
                    >
                      Вставить
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== index))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="content">Содержание статьи *</Label>
          <div className="flex items-center space-x-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertFormatting('bold')}
            >
              <Bold className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertFormatting('italic')}
            >
              <Italic className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertFormatting('link')}
            >
              <Link className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertFormatting('ul')}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertFormatting('ol')}
            >
              <ListOrdered className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <Textarea
          ref={textareaRef}
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Напишите содержание статьи... Вы можете использовать Markdown разметку и вставлять медиафайлы."
          rows={15}
          className="font-mono text-sm"
        />
        <p className="text-xs text-gray-500">
          Поддерживается Markdown разметка. Используйте кнопки выше для быстрого форматирования.
        </p>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button onClick={handleSubmit} disabled={loading}>
          {loading ? 'Сохранение...' : (article ? 'Обновить статью' : 'Создать статью')}
        </Button>
      </div>
    </div>
  );
}