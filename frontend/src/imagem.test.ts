import { describe, expect, it, vi } from 'vitest'
import { prepararImagem } from './imagem'

function prepararAmbiente(opcoes: { largura: number; altura: number; contexto?: boolean; blob?: boolean }) {
  const close = vi.fn()
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: opcoes.largura, height: opcoes.altura, close }),
  )
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    (opcoes.contexto === false ? null : { drawImage }) as never,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback) {
    callback(opcoes.blob === false ? null : new Blob(['png'], { type: 'image/png' }))
  })
  return { close, drawImage }
}

describe('prepararImagem', () => {
  it('rejeita arquivos que não são imagem', async () => {
    const arquivo = new File(['x'], 'a.txt', { type: 'text/plain' })
    await expect(prepararImagem(arquivo)).rejects.toThrow('Escolha um arquivo de imagem.')
  })

  it('avisa quando a imagem não pode ser lida', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('x')))
    const arquivo = new File(['x'], 'a.png', { type: 'image/png' })
    await expect(prepararImagem(arquivo)).rejects.toThrow('Não foi possível ler essa imagem')
  })

  it('reduz imagens grandes para no máximo 800 px e devolve um PNG', async () => {
    const { drawImage, close } = prepararAmbiente({ largura: 1600, altura: 800 })
    const arquivo = new File(['x'], 'a.jpg', { type: 'image/jpeg' })

    const blob = await prepararImagem(arquivo)

    expect(blob.type).toBe('image/png')
    // 1600x800 -> 800x400
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 800, 400)
    expect(close).toHaveBeenCalled()
  })

  it('não amplia imagens pequenas', async () => {
    const { drawImage } = prepararAmbiente({ largura: 200, altura: 100 })
    await prepararImagem(new File(['x'], 'a.png', { type: 'image/png' }))
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 200, 100)
  })

  it('falha quando o canvas não está disponível', async () => {
    prepararAmbiente({ largura: 10, altura: 10, contexto: false })
    await expect(
      prepararImagem(new File(['x'], 'a.png', { type: 'image/png' })),
    ).rejects.toThrow('Não foi possível processar a imagem.')
  })

  it('falha quando a conversão para PNG não gera arquivo', async () => {
    prepararAmbiente({ largura: 10, altura: 10, blob: false })
    await expect(
      prepararImagem(new File(['x'], 'a.png', { type: 'image/png' })),
    ).rejects.toThrow('Não foi possível converter a imagem.')
  })
})
