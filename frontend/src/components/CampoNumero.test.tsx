import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import CampoNumero from './CampoNumero'

function campo(onChange = vi.fn(), valor = 4) {
  render(<CampoNumero rotulo="Colunas" valor={valor} min={1} max={8} onChange={onChange} />)
  return { onChange, input: screen.getByLabelText('Colunas') as HTMLInputElement }
}

describe('CampoNumero', () => {
  it('mostra o valor inicial', () => {
    const { input } = campo()
    expect(input.value).toBe('4')
  })

  it('aplica o valor digitado quando está no intervalo', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '6' } })
    expect(onChange).toHaveBeenCalledWith(6)
  })

  it('permite apagar o campo sem aplicar valor', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '' } })
    expect(input.value).toBe('')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('não aplica valores fora do intervalo enquanto digita', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '20' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('ao sair do campo corrige valor acima do máximo', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '20' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(8)
    expect(input.value).toBe('8')
  })

  it('ao sair do campo corrige valor abaixo do mínimo', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '0' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(1)
  })

  it('ao sair com o campo vazio volta ao valor anterior', () => {
    const { input, onChange } = campo()
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenLastCalledWith(4)
    expect(input.value).toBe('4')
  })

  it('o Enter confirma o valor', () => {
    const { input, onChange } = campo()
    input.focus()
    fireEvent.change(input, { target: { value: '30' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onChange).toHaveBeenLastCalledWith(8)
  })

  it('acompanha mudanças externas do valor', () => {
    function Pai() {
      const [v, setV] = useState(2)
      return (
        <>
          <button onClick={() => setV(5)}>mudar</button>
          <CampoNumero rotulo="Linhas" valor={v} min={1} max={6} onChange={setV} />
        </>
      )
    }
    render(<Pai />)
    fireEvent.click(screen.getByText('mudar'))
    expect((screen.getByLabelText('Linhas') as HTMLInputElement).value).toBe('5')
  })
})
