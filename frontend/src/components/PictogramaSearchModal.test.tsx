import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import PictogramaSearchModal from './PictogramaSearchModal'
import { apiFetch } from '../http'
import { prepararImagem } from '../imagem'
import { enviarImagem } from '../api'

vi.mock('../http', () => ({ apiFetch: vi.fn() }))
vi.mock('../imagem', () => ({ prepararImagem: vi.fn() }))
vi.mock('../api', () => ({ enviarImagem: vi.fn() }))

function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function abrir() {
  const acoes = { onSelect: vi.fn(), onClose: vi.fn() }
  const { container } = render(<PictogramaSearchModal {...acoes} />)
  return { ...acoes, container }
}

describe('PictogramaSearchModal', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset()
    vi.mocked(prepararImagem).mockReset()
    vi.mocked(enviarImagem).mockReset()
  })

  it('não busca com o campo vazio', () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('busca, mostra os resultados e seleciona um', async () => {
    const lista = [
      { id: 1, palavra: 'casa', url: '/p/1.png' },
      { id: 2, palavra: 'casaco', url: '/p/2.png' },
    ]
    vi.mocked(apiFetch).mockResolvedValue(json(lista))
    const { onSelect } = abrir()

    fireEvent.change(screen.getByPlaceholderText(/Digite uma palavra/), { target: { value: 'casa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByText('casaco')).toBeInTheDocument()
    expect(vi.mocked(apiFetch).mock.calls[0][0]).toBe('/api/pictogramas?busca=casa')

    fireEvent.click(screen.getByText('casa'))
    expect(onSelect).toHaveBeenCalledWith(lista[0])
  })

  it('o Enter também dispara a busca', async () => {
    vi.mocked(apiFetch).mockResolvedValue(json([]))
    abrir()
    const campo = screen.getByPlaceholderText(/Digite uma palavra/)
    fireEvent.change(campo, { target: { value: 'sol' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    await waitFor(() => expect(apiFetch).toHaveBeenCalled())
  })

  it('avisa quando não há resultados', async () => {
    vi.mocked(apiFetch).mockResolvedValue(json([]))
    abrir()
    fireEvent.change(screen.getByPlaceholderText(/Digite uma palavra/), { target: { value: 'xyz' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Nenhum resultado.')).toBeInTheDocument()
  })

  it('mostra erro quando a busca falha', async () => {
    vi.mocked(apiFetch).mockResolvedValue(new Response(null, { status: 500 }))
    abrir()
    fireEvent.change(screen.getByPlaceholderText(/Digite uma palavra/), { target: { value: 'casa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Não foi possível buscar os pictogramas.')).toBeInTheDocument()
  })

  it('envia uma imagem do computador e seleciona com id 0', async () => {
    vi.mocked(prepararImagem).mockResolvedValue(new Blob(['x'], { type: 'image/png' }))
    vi.mocked(enviarImagem).mockResolvedValue({ id: 5, url: '/api/imagens/5' })
    const { onSelect, container } = abrir()

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const arquivo = new File(['x'], 'foto.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [arquivo] } })

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({ id: 0, palavra: '', url: '/api/imagens/5' }),
    )
  })

  it('mostra erro quando o envio da imagem falha', async () => {
    vi.mocked(prepararImagem).mockRejectedValue(new Error('Escolha um arquivo de imagem.'))
    const { container } = abrir()

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.txt', { type: 'text/plain' })] },
    })

    expect(await screen.findByText('Escolha um arquivo de imagem.')).toBeInTheDocument()
  })

  it('fecha com o Esc e com o botão ✕', () => {
    const { onClose } = abrir()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByLabelText('Fechar'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
