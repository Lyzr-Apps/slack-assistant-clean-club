'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import {
  RefreshCw,
  Settings,
  User,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Calendar,
  TrendingUp
} from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import type { NormalizedAgentResponse } from '@/lib/aiAgent'

// TypeScript interfaces from REAL test response
interface Task {
  task_id: string
  title: string
  description: string
  category: string
  priority: 'high' | 'medium' | 'low'
  estimated_hours: number
  dependencies: string[]
  source_agent: string
}

interface TaskResult {
  all_tasks: Task[]
  total_tasks: number
  categories: string[]
  total_estimated_hours: number
  summary: string
}

// Agent ID from workflow.json
const AGENT_ID = "6981ad0d32554bdca2ee3747"

// Priority color mapping
const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'medium':
      return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'low':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

// Settings state type
interface SettingsState {
  deliveryMethod: 'slack' | 'email'
  scheduleTime: string
  emailAddress: string
  lookbackPeriod: string
}

// Task Card Component (defined outside Home to prevent re-creation)
function TaskCard({ task, onMarkComplete }: { task: Task; onMarkComplete: (taskId: string) => void }) {
  const [completed, setCompleted] = useState(false)

  const handleComplete = () => {
    setCompleted(true)
    onMarkComplete(task.task_id)
  }

  return (
    <Card className={`transition-all ${completed ? 'opacity-50' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold text-gray-900">
              {task.title}
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-gray-600">
              {task.description}
            </CardDescription>
          </div>
          <Badge className={`${getPriorityColor(task.priority)} border shrink-0`}>
            {task.priority.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4 text-gray-600">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {task.estimated_hours}h
            </span>
            <span className="px-2 py-1 bg-gray-100 rounded text-xs font-medium">
              {task.category}
            </span>
          </div>
          <Button
            size="sm"
            variant={completed ? "outline" : "default"}
            onClick={handleComplete}
            disabled={completed}
            className={completed ? "text-green-600" : ""}
          >
            {completed ? (
              <>
                <CheckCircle className="h-4 w-4 mr-1" />
                Completed
              </>
            ) : (
              'Mark Complete'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// Settings Panel Component
function SettingsPanel({
  settings,
  onSettingsChange,
  onSave,
  onTest
}: {
  settings: SettingsState
  onSettingsChange: (settings: SettingsState) => void
  onSave: () => void
  onTest: () => void
}) {
  return (
    <div className="space-y-6 py-4">
      {/* Delivery Method */}
      <div className="space-y-3">
        <Label className="text-base font-semibold text-gray-900">Delivery Method</Label>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium">Slack DM</p>
            <p className="text-xs text-gray-500">Receive tasks in Slack</p>
          </div>
          <Switch
            checked={settings.deliveryMethod === 'email'}
            onCheckedChange={(checked) =>
              onSettingsChange({ ...settings, deliveryMethod: checked ? 'email' : 'slack' })
            }
          />
        </div>
        {settings.deliveryMethod === 'email' && (
          <div className="space-y-2 pt-2">
            <Label htmlFor="email" className="text-sm">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={settings.emailAddress}
              onChange={(e) => onSettingsChange({ ...settings, emailAddress: e.target.value })}
            />
          </div>
        )}
      </div>

      <Separator />

      {/* Schedule Time */}
      <div className="space-y-2">
        <Label htmlFor="time" className="text-base font-semibold text-gray-900">Schedule Time</Label>
        <p className="text-xs text-gray-500">When to send daily task digest</p>
        <Input
          id="time"
          type="time"
          value={settings.scheduleTime}
          onChange={(e) => onSettingsChange({ ...settings, scheduleTime: e.target.value })}
        />
      </div>

      <Separator />

      {/* Lookback Period */}
      <div className="space-y-2">
        <Label htmlFor="lookback" className="text-base font-semibold text-gray-900">Lookback Period</Label>
        <p className="text-xs text-gray-500">How far back to search for mentions</p>
        <Select
          value={settings.lookbackPeriod}
          onValueChange={(value) => onSettingsChange({ ...settings, lookbackPeriod: value })}
        >
          <SelectTrigger id="lookback">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="12h">Last 12 hours</SelectItem>
            <SelectItem value="24h">Last 24 hours</SelectItem>
            <SelectItem value="48h">Last 48 hours</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Action Buttons */}
      <div className="flex gap-3 pt-4">
        <Button onClick={onSave} className="flex-1 bg-[#10b981] hover:bg-[#059669]">
          Save Settings
        </Button>
        <Button onClick={onTest} variant="outline" className="flex-1">
          Test Delivery
        </Button>
      </div>
    </div>
  )
}

export default function Home() {
  const [response, setResponse] = useState<NormalizedAgentResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState<Date | null>(null)
  const [settings, setSettings] = useState<SettingsState>({
    deliveryMethod: 'slack',
    scheduleTime: '08:00',
    emailAddress: '',
    lookbackPeriod: '24h'
  })
  const [settingsSaved, setSettingsSaved] = useState(false)

  const generateTasks = async () => {
    setLoading(true)
    setError(null)
    try {
      const message = `Fetch my Slack mentions from the last ${settings.lookbackPeriod} and generate my task list. Search for messages where I was tagged and identify actionable items.`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response.status === 'success') {
        setResponse(result.response)
        setLastSync(new Date())
      } else {
        setError(result.response.message || 'Failed to generate tasks')
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkComplete = (taskId: string) => {
    console.log('Task completed:', taskId)
  }

  const handleSaveSettings = () => {
    setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2000)
  }

  const handleTestDelivery = () => {
    console.log('Testing delivery with settings:', settings)
    alert('Test delivery sent!')
  }

  // Extract task data from response
  const taskData = response?.result as TaskResult | undefined
  const tasks = taskData?.all_tasks || []
  const totalTasks = taskData?.total_tasks || 0
  const totalHours = taskData?.total_estimated_hours || 0
  const highPriorityCount = tasks.filter(t => t.priority === 'high').length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-[#1a1f36] text-white border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 bg-[#10b981] rounded-lg flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Slack Tag Tasks</h1>
                {lastSync && (
                  <p className="text-xs text-gray-400">
                    Last sync: {lastSync.toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-white hover:bg-gray-700">
                    <Settings className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Settings</SheetTitle>
                    <SheetDescription>
                      Configure your task delivery preferences
                    </SheetDescription>
                  </SheetHeader>
                  <SettingsPanel
                    settings={settings}
                    onSettingsChange={setSettings}
                    onSave={handleSaveSettings}
                    onTest={handleTestDelivery}
                  />
                  {settingsSaved && (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
                      Settings saved successfully!
                    </div>
                  )}
                </SheetContent>
              </Sheet>

              <div className="h-8 w-8 bg-gray-700 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-gray-300" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Tasks</p>
                  <p className="text-2xl font-bold text-gray-900">{totalTasks}</p>
                </div>
                <Calendar className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">High Priority</p>
                  <p className="text-2xl font-bold text-red-600">{highPriorityCount}</p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Est. Hours</p>
                  <p className="text-2xl font-bold text-gray-900">{totalHours}h</p>
                </div>
                <TrendingUp className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Generate Tasks Button */}
        <div className="mb-6">
          <Button
            onClick={generateTasks}
            disabled={loading}
            className="bg-[#10b981] hover:bg-[#059669] text-white font-semibold px-6"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Generating Tasks...
              </>
            ) : (
              <>
                <RefreshCw className="h-5 w-5 mr-2" />
                Generate Tasks Now
              </>
            )}
          </Button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </p>
          </div>
        )}

        {/* Task List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Today&apos;s Tasks</h2>
            {taskData?.summary && (
              <p className="text-sm text-gray-600 max-w-2xl">
                {taskData.summary}
              </p>
            )}
          </div>

          {tasks.length > 0 ? (
            <div className="space-y-4">
              {tasks.map((task) => (
                <TaskCard
                  key={task.task_id}
                  task={task}
                  onMarkComplete={handleMarkComplete}
                />
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-2">
              <CardContent className="py-12 text-center">
                <Calendar className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No tasks yet
                </h3>
                <p className="text-gray-600 mb-4">
                  Click &quot;Generate Tasks Now&quot; to fetch your Slack mentions and create your task list
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
