import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Prancha from './Prancha'
import type { Celula, Celulas } from '../types'

function celula(texto: string, extra: Partial<Celula> = {}): Celula {
  return {
    arasaacId: 1,
    url: `/img/${texto}`,
    texto,
    alinhHorizontal: 'centro',
    alinhVertical: 'base',
    corTexto: '#000000',
    corBorda: null,
    corFundo: null,
    ...extra,
  }
}

function montar(celulas: Celulas = {}, colunas = 3, linhas = 2) {
  const acoes = { onCelulaClick: vi.fn(), onRemover: vi.fn(), onMover: vi.fn() }
  const { container } = render(
    <Prancha colunas={colunas} linhas={linhas} celulas={celulas} {...acoes} />,
  )
  const celulasDom = container.querySelectorAll('.celula')
  return { ...acoes, container, celulasDom }
}

function dataTransfer() {
  const dados: Record<string, string> = {}
  return {
    dados,
    setData: (tipo: string, valor: string) => {
      dados[tipo] = valor
    },
    getData: (tipo: string) => dados[tipo] ?? '',
    effectAllowed: '',
    dropEffect: '',
  }
}

describe('Prancha', () => {
  it('desenha colunas x linhas células', () => {
    const { celulasDom } = montar({}, 3, 2)
    expect(celulasDom).toHaveLength(6)
  })

  it('mostra imagem e texto das células preenchidas', () => {
    montar({ '0-0': celula('casa') })
    expect(screen.getByAltText('casa')).toHaveAttribute('src', '/img/casa')
    expect(screen.getByText('casa')).toBeInTheDocument()
  })

  it('aplica a cor da fonte no texto', () => {
    montar({ '0-0': celula('casa', { corTexto: '#ffffff' }) })
    expect(screen.getByText('casa')).toHaveStyle({ color: '#ffffff' })
  })

  it('não mostra o texto quando ele está vazio', () => {
    const { container } = montar({ '0-0': celula('') })
    expect(container.querySelector('.celula-texto')).toBeNull()
  })

  it('avisa qual célula foi clicada', () => {
    const { onCelulaClick, celulasDom } = montar()
    fireEvent.click(celulasDom[4])
    expect(onCelulaClick).toHaveBeenCalledWith('1-1')
  })

  it('o Enter também aciona a célula', () => {
    const { onCelulaClick, celulasDom } = montar()
    fireEvent.keyDown(celulasDom[1], { key: 'Enter' })
    expect(onCelulaClick).toHaveBeenCalledWith('0-1')
  })

  it('remove sem abrir a edição', () => {
    const { onRemover, onCelulaClick } = montar({ '0-0': celula('casa') })
    fireEvent.click(screen.getByLabelText('Remover pictograma'))
    expect(onRemover).toHaveBeenCalledWith('0-0')
    expect(onCelulaClick).not.toHaveBeenCalled()
  })

  it('só células preenchidas podem ser arrastadas', () => {
    const { celulasDom } = montar({ '0-0': celula('casa') })
    expect(celulasDom[0]).toHaveAttribute('draggable', 'true')
    expect(celulasDom[1]).toHaveAttribute('draggable', 'false')
  })

  it('arrastar e soltar chama onMover com origem e destino', () => {
    const { onMover, celulasDom } = montar({ '0-0': celula('casa') })
    const dt = dataTransfer()

    fireEvent.dragStart(celulasDom[0], { dataTransfer: dt })
    expect(celulasDom[0]).toHaveClass('arrastando')

    fireEvent.dragOver(celulasDom[2], { dataTransfer: dt })
    expect(celulasDom[2]).toHaveClass('alvo')

    fireEvent.drop(celulasDom[2], { dataTransfer: dt })
    expect(onMover).toHaveBeenCalledWith('0-0', '0-2')
    expect(celulasDom[0]).not.toHaveClass('arrastando')
    expect(celulasDom[2]).not.toHaveClass('alvo')
  })

  it('soltar sem ter arrastado nada não move', () => {
    const { onMover, celulasDom } = montar({ '0-0': celula('casa') })
    fireEvent.drop(celulasDom[1], { dataTransfer: dataTransfer() })
    expect(onMover).not.toHaveBeenCalled()
  })

  it('cancelar o arrasto limpa o destaque', () => {
    const { celulasDom } = montar({ '0-0': celula('casa') })
    const dt = dataTransfer()
    fireEvent.dragStart(celulasDom[0], { dataTransfer: dt })
    fireEvent.dragEnd(celulasDom[0], { dataTransfer: dt })
    expect(celulasDom[0]).not.toHaveClass('arrastando')
  })
})
