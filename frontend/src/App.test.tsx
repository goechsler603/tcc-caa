import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import * as api from './api'
import * as auth from './apiAuth'
import * as pdf from './exportarPdf'
import { EVENTO_SESSAO_EXPIRADA } from './http'

vi.mock('./api', async (original) => {
  const real = await original<typeof import('./api')>()
  return {
    ...real,
    listarPranchas: vi.fn(),
    buscarPrancha: vi.fn(),
    criarPrancha: vi.fn(),
    atualizarPrancha: vi.fn(),
    excluirPrancha: vi.fn(),
  }
})
vi.mock('./apiAuth', () => ({
  sessaoAtual: vi.fn(),
  entrar: vi.fn(),
  sair: vi.fn(),
}))
vi.mock('./exportarPdf', () => ({ exportarPdf: vi.fn() }))
vi.mock('./http', async (original) => ({
  ...(await original<typeof import('./http')>()),
  apiFetch: vi.fn(),
}))

import { apiFetch } from './http'

const pictograma = { id: 7, palavra: 'casa', url: '/p/7.png' }

function logado() {
  vi.mocked(auth.sessaoAtual).mockResolvedValue({ autenticado: true, usuario: 'admin' })
  vi.mocked(api.listarPranchas).mockResolvedValue([])
}

async function abrirApp() {
  render(<App />)
  await screen.findByRole('button', { name: '+ Nova Prancha' })
}

function celulas() {
  return document.querySelectorAll('.celula')
}

// Escolhe um pictograma na célula indicada, usando a busca simulada
async function colocarPictograma(indice: number) {
  vi.mocked(apiFetch).mockResolvedValue(
    new Response(JSON.stringify([pictograma]), { status: 200 }),
  )
  fireEvent.click(celulas()[indice])
  fireEvent.change(screen.getByPlaceholderText(/Digite uma palavra/), {
    target: { value: 'casa' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
  // o resultado da busca (as células preenchidas também são "botões" com o texto casa)
  await waitFor(() => expect(document.querySelector('.resultado')).not.toBeNull())
  fireEvent.click(document.querySelector('.resultado') as HTMLElement)
  await waitFor(() => expect(document.querySelector('.modal-fundo')).toBeNull())
}

describe('App', () => {
  beforeEach(() => {
    vi.mocked(auth.sessaoAtual).mockReset()
    vi.mocked(auth.sair).mockReset()
    vi.mocked(api.listarPranchas).mockReset()
    vi.mocked(api.buscarPrancha).mockReset()
    vi.mocked(api.criarPrancha).mockReset()
    vi.mocked(api.atualizarPrancha).mockReset()
    vi.mocked(api.excluirPrancha).mockReset()
    vi.mocked(pdf.exportarPdf).mockReset()
    vi.mocked(apiFetch).mockReset()
  })

  it('mostra a tela de login quando não há sessão', async () => {
    vi.mocked(auth.sessaoAtual).mockResolvedValue({ autenticado: false, usuario: null })
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('com sessão ativa mostra o editor e o nome do usuário', async () => {
    logado()
    await abrirApp()
    expect(screen.getByText('admin')).toBeInTheDocument()
    expect(celulas()).toHaveLength(12) // 4 colunas x 3 linhas
  })

  it('volta ao login quando a sessão expira', async () => {
    logado()
    await abrirApp()
    window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA))
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('muda a quantidade de colunas e linhas', async () => {
    logado()
    await abrirApp()
    fireEvent.change(screen.getByLabelText('Colunas'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Linhas'), { target: { value: '2' } })
    expect(celulas()).toHaveLength(4)
  })

  it('adiciona um pictograma pela busca', async () => {
    logado()
    await abrirApp()
    await colocarPictograma(0)
    expect(await screen.findByAltText('casa')).toBeInTheDocument()
  })

  it('sair encerra a sessão e volta ao login', async () => {
    logado()
    vi.mocked(auth.sair).mockResolvedValue(undefined)
    await abrirApp()
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(auth.sair).toHaveBeenCalled()
  })
})
