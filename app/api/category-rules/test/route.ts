import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

// POST /api/category-rules/test — tester un libellé contre les règles
export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { label } = await request.json()
  if (!label) return NextResponse.json({ matched: false, category_id: null })

  const { data: rules } = await supabase
    .from('category_rules')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('priority', { ascending: false })

  if (!rules?.length) return NextResponse.json({ matched: false, category_id: null })

  const lowerLabel = label.toLowerCase()
  const matched = rules.find(r => lowerLabel.includes(r.pattern.toLowerCase()))

  return NextResponse.json({
    matched: !!matched,
    category_id: matched?.category_id ?? null,
    rule: matched ?? null,
  })
}
