import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Calendar, User, Edit, Trash2, Image, Video, Music, FileText } from 'lucide-react'

interface MediaFile {
  id: string
  name: string
  type: string
  size: number
  url?: string
}

interface Article {
  id: string
  title: string
  content: string
  category: string
  authorName: string
  authorId: string
  createdAt: string
  updatedAt: string
  mediaFiles?: MediaFile[]
}

interface ArticleCardProps {
  article: Article
  currentUserId?: string
  onClick: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ArticleCard({ article, currentUserId, onClick, onEdit, onDelete }: ArticleCardProps) {
  const isAuthor = currentUserId === article.authorId
  const createdDate = new Date(article.createdAt).toLocaleDateString('ru-RU')
  
  const getMediaIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />
    if (type.startsWith('video/')) return <Video className="w-4 h-4" />
    if (type.startsWith('audio/')) return <Music className="w-4 h-4" />
    return <FileText className="w-4 h-4" />
  }
  
  const mediaCount = article.mediaFiles?.length || 0
  
  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1" onClick={onClick}>
            <CardTitle className="text-lg mb-2 hover:text-blue-600">
              {article.title}
            </CardTitle>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center">
                <User className="w-4 h-4 mr-1" />
                {article.authorName}
              </div>
              <div className="flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                {createdDate}
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Badge variant="secondary">{article.category}</Badge>
            {isAuthor && (
              <div className="flex space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEdit?.()
                  }}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete?.()
                  }}
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent onClick={onClick}>
        <p className="text-gray-700 mb-3 line-clamp-3">
          {article.content.substring(0, 200)}
          {article.content.length > 200 && '...'}
        </p>
        
        {mediaCount > 0 && (
          <div className="pt-3 border-t">
            <div className="flex items-center text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                {article.mediaFiles?.slice(0, 3).map((file) => (
                  <div key={file.id} className="flex items-center">
                    {getMediaIcon(file.type)}
                  </div>
                ))}
                <span className="ml-2">
                  {mediaCount} медиафайл{mediaCount > 1 ? (mediaCount > 4 ? 'ов' : 'а') : ''}
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}