import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { EyeIcon, EyeOffIcon, Loader2Icon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import { useAuthContext } from '../../../context/AuthContext'
import { ApiError } from '../../../api/client'
import { EVENT_NAME } from '../../../config'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { FormField } from '@/components/app/FormField/FormField'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'

export function LoginPage() {
  usePageTitle('Log in | Admin')
  const { login } = useAuthContext()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/admin/nominations')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageContainer variant="narrow" className="flex min-h-screen min-w-screen items-center bg-brand-deep py-10">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-on-deep">{EVENT_NAME}</h1>
          <p className="text-sm text-on-deep-muted">Admin dashboard</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Log in</CardTitle>
            <CardDescription>Sign in to review nominations and manage nominees.</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <p role="alert" className="mb-4 text-sm text-destructive">
                {error}
              </p>
            )}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <FormField id="email" label="Email">
                <Input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>

              <div className="relative">
                <FormField id="password" label="Password">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute bottom-0 right-0 h-10 w-10"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <AppIcon icon={EyeOffIcon} size="sm" /> : <AppIcon icon={EyeIcon} size="sm" />}
                </Button>
              </div>

              <Button type="submit" disabled={submitting} aria-label={submitting ? 'Logging in' : undefined} className="w-full">
                {submitting && (
                  <AppIcon
                    icon={Loader2Icon}
                    size="sm"
                    aria-hidden={undefined}
                    role="status"
                    aria-label="Working"
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                Log in
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
