import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import EditarCelulaModal from './EditarCelulaModal'
import type { Celula } from '../types'

const celula: Celula = {
  arasaacId: 1,
  url: '/img',
  texto: 'casa',
  alinhHorizontal: 'centro',
  alinhVertical: 'base',
  corTexto: '#000000',
  corBorda: '#ff0000',
  corFundo: null,
}

function abrir(props: Partial<Parameters<typeof EditarCelulaModal>[0]> = {}) {
  const acoes = {
    onChange: vi.fn(),
    onTrocar: vi.fn(),
    onRemover: vi.fn(),
    onClose: vi.fn(),
  }
  render(<EditarCelulaModal celula={celula} {...acoes} {...props} />)
  return acoes
}

describe('EditarCelulaModal', () => {
  it('mostra o texto atual da célula', () => {
    abrir()
    expect(screen.getByLabelText('Texto do pictograma')).toHaveValue('casa')
  })

  it('atualiza o texto', () => {
    const { onChange } = abrir()
    fireEvent.change(screen.getByLabelText('Texto do pictograma'), { target: { value: 'carro' } })
    expect(onChange).toHaveBeenCalledWith({ ...celula, texto: 'carro' })
  })

  it('muda o alinhamento horizontal e o vertical', () => {
    const { onChange } = abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Esquerda' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...celula, alinhHorizontal: 'esquerda' })
    fireEvent.click(screen.getByRole('button', { name: 'Topo' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...celula, alinhVertical: 'topo' })
  })

  it('marca a opção ativa com aria-pressed', () => {
    abrir()
    expect(screen.getByRole('button', { name: 'Centro' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Direita' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('troca a cor da fonte entre preta e branca', () => {
    const { onChange } = abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Branca' }))
    expect(onChange).toHaveBeenCalledWith({ ...celula, corTexto: '#ffffff' })
  })

  it('escolhe a cor da borda e remove a cor com "Sem cor"', () => {
    const { onChange } = abrir()
    fireEvent.change(screen.getByLabelText('Cor da borda'), { target: { value: '#00ff00' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...celula, corBorda: '#00ff00' })

    const semCor = screen.getAllByRole('button', { name: 'Sem cor' })
    expect(semCor[0]).toBeEnabled() // borda tem cor
    expect(semCor[1]).toBeDisabled() // fundo já está sem cor
    fireEvent.click(semCor[0])
    expect(onChange).toHaveBeenLastCalledWith({ ...celula, corBorda: null })
  })

  it('escolhe a cor do fundo', () => {
    const { onChange } = abrir()
    fireEvent.change(screen.getByLabelText('Cor do fundo'), { target: { value: '#0000ff' } })
    expect(onChange).toHaveBeenCalledWith({ ...celula, corFundo: '#0000ff' })
  })

  it('aciona trocar, remover e concluir', () => {
    const { onTrocar, onRemover, onClose } = abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Trocar pictograma' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }))
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(onTrocar).toHaveBeenCalled()
    expect(onRemover).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('fecha com o Esc e com o botão ✕', () => {
    const { onClose } = abrir()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByLabelText('Fechar'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
