import { describe, expect, it, vi } from 'vitest'
import { entrar, sair, sessaoAtual } from './apiAuth'

function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('sessaoAtual', () => {
  it('devolve o estado da sessão', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(json({ autenticado: true, usuario: 'admin' })),
    )
    await expect(sessaoAtual()).resolves.toEqual({ autenticado: true, usuario: 'admin' })
  })

  it('lança erro quando o servidor falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
    await expect(sessaoAtual()).rejects.toThrow('Erro 500')
  })
})

describe('entrar', () => {
  it('envia o formulário de login e devolve a sessão', async () => {
    document.cookie = 'XSRF-TOKEN=tok'
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 })) // login
      .mockResolvedValueOnce(json({ autenticado: true, usuario: 'admin' })) // sessão
    vi.stubGlobal('fetch', fetchMock)

    const sessao = await entrar('admin', 'senha123')

    expect(sessao.usuario).toBe('admin')
    const [url, opcoes] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/login')
    expect(opcoes.method).toBe('POST')
    expect((opcoes.body as URLSearchParams).get('username')).toBe('admin')
    expect((opcoes.body as URLSearchParams).get('password')).toBe('senha123')
  })

  it('busca a sessão antes para obter o cookie CSRF quando ele não existe', async () => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ autenticado: false, usuario: null })) // pega o cookie
      .mockResolvedValueOnce(new Response(null, { status: 204 })) // login
      .mockResolvedValueOnce(json({ autenticado: true, usuario: 'admin' }))
    vi.stubGlobal('fetch', fetchMock)

    await entrar('admin', 'senha123')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/sessao')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/login')
  })

  it('informa usuário ou senha incorretos no 401', async () => {
    document.cookie = 'XSRF-TOKEN=tok'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    await expect(entrar('admin', 'errada')).rejects.toThrow('Usuário ou senha incorretos.')
  })

  it('informa falha genérica nos outros erros', async () => {
    document.cookie = 'XSRF-TOKEN=tok'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
    await expect(entrar('admin', 'x')).rejects.toThrow('Não foi possível entrar')
  })
})

describe('sair', () => {
  it('chama o logout com POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await sair()
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/logout')
    expect(fetchMock.mock.calls[0][1].method).toBe('POST')
  })
})
