import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import LoginPage from './LoginPage'
import { entrar } from '../apiAuth'

vi.mock('../apiAuth', () => ({ entrar: vi.fn() }))

function preencher(login: string, senha: string) {
  fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: login } })
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: senha } })
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(entrar).mockReset()
  })

  it('exige usuário e senha', () => {
    const onEntrou = vi.fn()
    render(<LoginPage onEntrou={onEntrou} />)
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o usuário e a senha.')
    expect(entrar).not.toHaveBeenCalled()
  })

  it('entra com sucesso e avisa quem é o usuário', async () => {
    vi.mocked(entrar).mockResolvedValue({ autenticado: true, usuario: 'admin' })
    const onEntrou = vi.fn()
    render(<LoginPage onEntrou={onEntrou} />)

    preencher(' admin ', 'senha123')
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(onEntrou).toHaveBeenCalledWith('admin'))
    expect(entrar).toHaveBeenCalledWith('admin', 'senha123')
  })

  it('mostra o erro e limpa a senha quando o login falha', async () => {
    vi.mocked(entrar).mockRejectedValue(new Error('Usuário ou senha incorretos.'))
    const onEntrou = vi.fn()
    render(<LoginPage onEntrou={onEntrou} />)

    preencher('admin', 'errada')
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.')
    expect((screen.getByLabelText('Senha') as HTMLInputElement).value).toBe('')
    expect(onEntrou).not.toHaveBeenCalled()
  })
})
