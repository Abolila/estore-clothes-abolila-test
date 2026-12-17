/**
 * @fileoverview Translation management component
 * 
 * @module app/[locale]/admin/settings/translations/TranslationsManager
 */

'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  Plus,
  Download,
  Upload,
  Save,
  X,
  Check,
  Edit2,
} from 'lucide-react'
import { Button, Input, Select, Modal } from '@/components/admin/ui'

interface TranslationData {
  [key: string]: {
    [locale: string]: { id: string; value: string }
  }
}

interface TranslationsManagerProps {
  initialData: TranslationData
  locale: string
}

export function TranslationsManager({
  initialData,
}: TranslationsManagerProps) {
  const [data, setData] = useState(initialData)
  const [search, setSearch] = useState('')
  const [filterLocale, setFilterLocale] = useState<string>('all')
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Record<string, string>>({})
  const [showAddModal, setShowAddModal] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [newValues, setNewValues] = useState({ ar: '', en: '', he: '' })
  const [bulkMode, setBulkMode] = useState(false)
  const [bulkEdits, setBulkEdits] = useState<Record<string, Record<string, string>>>({})
  const [, startTransition] = useTransition()
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const localeOptions = [
    { value: 'all', label: 'All Languages' },
    { value: 'ar', label: 'Arabic (العربية)' },
    { value: 'en', label: 'English' },
    { value: 'he', label: 'Hebrew (עברית)' },
  ]

  // Filter data
  const filteredKeys = Object.keys(data).filter((key) => {
    if (search) {
      const searchLower = search.toLowerCase()
      if (key.toLowerCase().includes(searchLower)) return true
      
      const values = data[key]
      return Object.values(values).some((v) =>
        v.value.toLowerCase().includes(searchLower)
      )
    }
    return true
  })

  const startEdit = (key: string) => {
    setEditingKey(key)
    setEditValues({
      ar: data[key]?.ar?.value || '',
      en: data[key]?.en?.value || '',
      he: data[key]?.he?.value || '',
    })
  }

  const cancelEdit = () => {
    setEditingKey(null)
    setEditValues({})
  }

  const saveEdit = async () => {
    if (!editingKey) return

    try {
      const updates = Object.entries(editValues).map(([loc, value]) => ({
        key: editingKey,
        locale: loc,
        value,
      }))

      const response = await fetch('/api/admin/translations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        // Update local state
        setData((prev) => ({
          ...prev,
          [editingKey]: {
            ar: { id: prev[editingKey]?.ar?.id || '', value: editValues.ar },
            en: { id: prev[editingKey]?.en?.id || '', value: editValues.en },
            he: { id: prev[editingKey]?.he?.id || '', value: editValues.he },
          },
        }))
        setEditingKey(null)
        setEditValues({})
      }
    } catch (error) {
      console.error('Save failed:', error)
    }
  }

  const addTranslation = async () => {
    if (!newKey.trim()) return

    try {
      const items = Object.entries(newValues)
        .filter(([, value]) => value.trim())
        .map(([loc, value]) => ({
          key: newKey,
          locale: loc,
          value,
        }))

      const response = await fetch('/api/admin/translations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items),
      })

      if (response.ok) {
        setData((prev) => ({
          ...prev,
          [newKey]: {
            ar: { id: '', value: newValues.ar },
            en: { id: '', value: newValues.en },
            he: { id: '', value: newValues.he },
          },
        }))
        setShowAddModal(false)
        setNewKey('')
        setNewValues({ ar: '', en: '', he: '' })
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Add failed:', error)
    }
  }

  const handleExport = () => {
    window.open('/api/admin/translations/export', '_blank')
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const json = JSON.parse(text)

      const response = await fetch('/api/admin/translations/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      })

      const result = await response.json()

      if (response.ok) {
        alert(result.message)
        startTransition(() => {
          router.refresh()
        })
      } else {
        alert('Import failed: ' + result.error)
      }
    } catch {
      alert('Invalid JSON file')
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const saveBulkEdits = async () => {
    const updates: Array<{ key: string; locale: string; value: string }> = []

    Object.entries(bulkEdits).forEach(([key, locales]) => {
      Object.entries(locales).forEach(([loc, value]) => {
        updates.push({ key, locale: loc, value })
      })
    })

    if (updates.length === 0) {
      setBulkMode(false)
      return
    }

    try {
      const response = await fetch('/api/admin/translations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        setBulkMode(false)
        setBulkEdits({})
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Bulk save failed:', error)
    }
  }

  const updateBulkEdit = (key: string, loc: string, value: string) => {
    setBulkEdits((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [loc]: value,
      },
    }))
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search keys or values..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            className="w-64"
          />
          <Select
            options={localeOptions}
            value={filterLocale}
            onChange={(e) => setFilterLocale(e.target.value)}
            className="w-40"
          />
        </div>

        <div className="flex items-center gap-2">
          {bulkMode ? (
            <>
              <Button variant="outline" onClick={() => { setBulkMode(false); setBulkEdits({}) }}>
                Cancel
              </Button>
              <Button onClick={saveBulkEdits} leftIcon={<Save className="h-4 w-4" />}>
                Save All Changes
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setBulkMode(true)}>
                Bulk Edit
              </Button>
              <Button variant="outline" onClick={handleImportClick} leftIcon={<Upload className="h-4 w-4" />}>
                Import
              </Button>
              <Button variant="outline" onClick={handleExport} leftIcon={<Download className="h-4 w-4" />}>
                Export
              </Button>
              <Button onClick={() => setShowAddModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Add Key
              </Button>
            </>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        className="hidden"
      />

      {/* Translations Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Key
              </th>
              {(filterLocale === 'all' || filterLocale === 'en') && (
                <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                  English
                </th>
              )}
              {(filterLocale === 'all' || filterLocale === 'ar') && (
                <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground" dir="rtl">
                  العربية
                </th>
              )}
              {(filterLocale === 'all' || filterLocale === 'he') && (
                <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground" dir="rtl">
                  עברית
                </th>
              )}
              {!bulkMode && (
                <th className="w-20 px-4 py-3"></th>
              )}
            </tr>
          </thead>
          <tbody>
            {filteredKeys.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No translations found
                </td>
              </tr>
            ) : (
              filteredKeys.map((key) => {
                const isEditing = editingKey === key
                const values = data[key] || {}

                return (
                  <tr key={key} className="border-t hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-sm">{key}</td>
                    
                    {(filterLocale === 'all' || filterLocale === 'en') && (
                      <td className="px-4 py-3">
                        {bulkMode ? (
                          <Input
                            value={bulkEdits[key]?.en ?? values.en?.value ?? ''}
                            onChange={(e) => updateBulkEdit(key, 'en', e.target.value)}
                            className="text-sm"
                          />
                        ) : isEditing ? (
                          <Input
                            value={editValues.en}
                            onChange={(e) => setEditValues((v) => ({ ...v, en: e.target.value }))}
                          />
                        ) : (
                          <span className="text-sm">{values.en?.value || '-'}</span>
                        )}
                      </td>
                    )}
                    
                    {(filterLocale === 'all' || filterLocale === 'ar') && (
                      <td className="px-4 py-3" dir="rtl">
                        {bulkMode ? (
                          <Input
                            value={bulkEdits[key]?.ar ?? values.ar?.value ?? ''}
                            onChange={(e) => updateBulkEdit(key, 'ar', e.target.value)}
                            className="text-sm"
                            dir="rtl"
                          />
                        ) : isEditing ? (
                          <Input
                            value={editValues.ar}
                            onChange={(e) => setEditValues((v) => ({ ...v, ar: e.target.value }))}
                            dir="rtl"
                          />
                        ) : (
                          <span className="text-sm">{values.ar?.value || '-'}</span>
                        )}
                      </td>
                    )}
                    
                    {(filterLocale === 'all' || filterLocale === 'he') && (
                      <td className="px-4 py-3" dir="rtl">
                        {bulkMode ? (
                          <Input
                            value={bulkEdits[key]?.he ?? values.he?.value ?? ''}
                            onChange={(e) => updateBulkEdit(key, 'he', e.target.value)}
                            className="text-sm"
                            dir="rtl"
                          />
                        ) : isEditing ? (
                          <Input
                            value={editValues.he}
                            onChange={(e) => setEditValues((v) => ({ ...v, he: e.target.value }))}
                            dir="rtl"
                          />
                        ) : (
                          <span className="text-sm">{values.he?.value || '-'}</span>
                        )}
                      </td>
                    )}
                    
                    {!bulkMode && (
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={saveEdit}>
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={cancelEdit}>
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        ) : (
                          <Button variant="ghost" size="icon" onClick={() => startEdit(key)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Translation Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Translation Key"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="Translation Key"
            placeholder="e.g., home.hero.title"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            helperText="Use dot notation for nested keys"
          />
          
          <Input
            label="English"
            value={newValues.en}
            onChange={(e) => setNewValues((v) => ({ ...v, en: e.target.value }))}
          />
          
          <Input
            label="العربية (Arabic)"
            value={newValues.ar}
            onChange={(e) => setNewValues((v) => ({ ...v, ar: e.target.value }))}
            dir="rtl"
          />
          
          <Input
            label="עברית (Hebrew)"
            value={newValues.he}
            onChange={(e) => setNewValues((v) => ({ ...v, he: e.target.value }))}
            dir="rtl"
          />

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button onClick={addTranslation} disabled={!newKey.trim()}>
              Add Translation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
