import React from 'react'
import { Button } from './ui/button'
import { Search, Plus, LogOut, Book } from 'lucide-react'
import { Input } from './ui/input'

interface HeaderProps {
  user: any
  onSignIn: () => void
  onSignOut: () => void
  onCreateArticle: () => void
  searchQuery: string
  onSearchChange: (query: string) => void
  onSearch: () => void
}

export function Header({ user, onSignIn, onSignOut, onCreateArticle, searchQuery, onSearchChange, onSearch }: HeaderProps) {
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSearch()
    }
  }

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Book className="w-8 h-8 text-blue-600 mr-3" />
            <span className="text-xl font-bold text-gray-900">Энциклопедия</span>
          </div>
          
          <div className="flex-1 max-w-lg mx-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Поиск статей..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyPress={handleKeyPress}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {user ? (
              <>
                <Button onClick={onCreateArticle} className="flex items-center">
                  <Plus className="w-4 h-4 mr-2" />
                  Создать статью
                </Button>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">
                    Привет, {user.user_metadata?.name || user.email}
                  </span>
                  <Button variant="outline" size="sm" onClick={onSignOut}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Выйти
                  </Button>
                </div>
              </>
            ) : (
              <Button onClick={onSignIn}>
                Войти через Google
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}