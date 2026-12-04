import { describe, expect, it, vi } from 'vitest'
import { EVENTO_SESSAO_EXPIRADA, apiFetch, lerCookie } from './http'

function resposta(status: number) {
  return new Response(null, { status })
}

describe('lerCookie', () => {
  it('devolve o valor do cookie pedido', () => {
    document.cookie = 'XSRF-TOKEN=abc%20123'
    expect(lerCookie('XSRF-TOKEN')).toBe('abc 123')
  })

  it('devolve null quando o cookie não existe', () => {
    expect(lerCookie('nao-existe')).toBeNull()
  })
})

describe('apiFetch', () => {
  it('não envia o token CSRF em requisições GET', async () => {
    document.cookie = 'XSRF-TOKEN=token-csrf'
    const fetchMock = vi.fn().mockResolvedValue(resposta(200))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/api/pranchas')

    const cabecalhos = fetchMock.mock.calls[0][1].headers as Headers
    expect(cabecalhos.has('X-XSRF-TOKEN')).toBe(false)
  })

  it('envia o token CSRF em requisições que alteram dados', async () => {
    document.cookie = 'XSRF-TOKEN=token-csrf'
    const fetchMock = vi.fn().mockResolvedValue(resposta(200))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/api/pranchas', { method: 'POST' })

    const cabecalhos = fetchMock.mock.calls[0][1].headers as Headers
    expect(cabecalhos.get('X-XSRF-TOKEN')).toBe('token-csrf')
  })

  it('avisa a tela quando a sessão expira (401)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(401)))
    const ouvinte = vi.fn()
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)

    await apiFetch('/api/pranchas')

    expect(ouvinte).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)
  })

  it('não avisa a sessão expirada em rotas de autenticação', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(401)))
    const ouvinte = vi.fn()
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)

    await apiFetch('/api/auth/login', { method: 'POST' })

    expect(ouvinte).not.toHaveBeenCalled()
    window.removeEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)
  })
})
