'use client'

import React, { useState, useRef, useEffect } from 'react'

import type { Header as HeaderType } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import Link from 'next/link'
import { SearchIcon, ChevronDownIcon } from 'lucide-react'

export const HeaderNav: React.FC<{ data: HeaderType }> = ({ data }) => {
  const navItems = data?.navItems || []
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Static Japanese navigation items with PetPal-inspired design
  const japaneseNavItems = [
    { label: '私たちについて', href: '/about' },
    { label: 'カテゴリー', href: '/categories', hasDropdown: true },
    { label: 'レビュー', href: '/reviews' },
    { label: 'お問い合わせ', href: '/contact' },
  ]

  // Sample category items for dropdown
  const categoryItems = [
    { label: 'テクノロジー', href: '/categories/technology' },
    { label: 'ライフスタイル', href: '/categories/lifestyle' },
    { label: 'ビジネス', href: '/categories/business' },
    { label: 'エンターテイメント', href: '/categories/entertainment' },
  ]

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`
    }
  }

  return (
    <nav className="flex gap-6 items-center">
      {/* Japanese Navigation Items */}
      {japaneseNavItems.map((item, i) => (
        <div key={i} className="relative" ref={item.hasDropdown ? dropdownRef : undefined}>
          {item.hasDropdown ? (
            <>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-1 text-gray-700 hover:text-golden-yellow transition-colors duration-200 font-medium"
              >
                {item.label}
                <ChevronDownIcon className={`w-4 h-4 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {/* Categories Dropdown */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-100 py-2 z-50">
                  {categoryItems.map((category, idx) => (
                    <Link
                      key={idx}
                      href={category.href}
                      className="block px-4 py-2 text-gray-700 hover:bg-pastel-yellow hover:text-gray-900 transition-colors duration-150"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      {category.label}
                    </Link>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Link 
              href={item.href}
              className="text-gray-700 hover:text-golden-yellow transition-colors duration-200 font-medium"
            >
              {item.label}
            </Link>
          )}
        </div>
      ))}

      {/* CMS Navigation Items (fallback) */}
      {navItems.map(({ link }, i) => {
        return (
          <CMSLink 
            key={`cms-${i}`} 
            {...link} 
            appearance="link"
            className="text-gray-700 hover:text-golden-yellow transition-colors duration-200 font-medium"
          />
        )
      })}

      {/* Enhanced Search Box */}
      <div className="flex items-center gap-3">
        <form onSubmit={handleSearch} className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="検索..."
            className="w-64 px-4 py-2 pl-10 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-golden-yellow focus:border-transparent transition-all duration-200"
          />
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <button
            type="submit"
            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-golden-yellow text-white px-3 py-1 rounded-full text-sm hover:bg-yellow-500 transition-colors duration-200"
          >
            検索
          </button>
        </form>
      </div>
    </nav>
  )
}
