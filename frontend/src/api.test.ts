import { describe, expect, it, vi } from 'vitest'
import {
  atualizarPrancha,
  buscarPrancha,
  celulasParaDTO,
  criarPrancha,
  dtoParaCelulas,
  enviarImagem,
  excluirPrancha,
  listarPranchas,
  type CelulaDTO,
  type PranchaDTO,
} from './api'
import type { Celulas } from './types'

function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const dtoVazio: PranchaDTO = { id: null, titulo: 'T', colunas: 2, linhas: 2, celulas: [] }

describe('celulasParaDTO', () => {
  it('converte a chave "linha-coluna" em números e mantém os campos', () => {
    const celulas: Celulas = {
      '1-2': {
        arasaacId: 77,
        url: '/img',
        texto: 'casa',
        alinhHorizontal: 'direita',
        alinhVertical: 'topo',
        corTexto: '#ffffff',
        corBorda: '#ff0000',
        corFundo: null,
      },
    }
    expect(celulasParaDTO(celulas)).toEqual([
      {
        linha: 1,
        coluna: 2,
        arasaacId: 77,
        texto: 'casa',
        imagemUrl: '/img',
        alinhHorizontal: 'direita',
        alinhVertical: 'topo',
        corTexto: '#ffffff',
        corBorda: '#ff0000',
        corFundo: null,
      },
    ])
  })

  it('usa arasaacId null para imagens enviadas pelo usuário (id 0)', () => {
    const celulas: Celulas = {
      '0-0': {
        arasaacId: 0,
        url: '/api/imagens/5',
        texto: '',
        alinhHorizontal: 'centro',
        alinhVertical: 'base',
        corTexto: '#000000',
        corBorda: null,
        corFundo: null,
      },
    }
    expect(celulasParaDTO(celulas)[0].arasaacId).toBeNull()
  })
})

describe('dtoParaCelulas', () => {
  it('aplica valores padrão para pranchas salvas antes dos novos campos', () => {
    const lista: CelulaDTO[] = [
      {
        linha: 0,
        coluna: 1,
        arasaacId: null,
        texto: null,
        imagemUrl: null,
        alinhHorizontal: null,
        alinhVertical: null,
        corTexto: null,
        corBorda: null,
        corFundo: null,
      },
    ]
    expect(dtoParaCelulas(lista)['0-1']).toEqual({
      arasaacId: 0,
      url: '',
      texto: '',
      alinhHorizontal: 'centro',
      alinhVertical: 'base',
      corTexto: '#000000',
      corBorda: null,
      corFundo: null,
    })
  })

  it('mantém a fonte branca e converte de volta sem perder dados', () => {
    const original: Celulas = {
      '2-3': {
        arasaacId: 10,
        url: '/x',
        texto: 'oi',
        alinhHorizontal: 'esquerda',
        alinhVertical: 'meio',
        corTexto: '#ffffff',
        corBorda: '#00ff00',
        corFundo: '#0000ff',
      },
    }
    expect(dtoParaCelulas(celulasParaDTO(original))).toEqual(original)
  })
})

describe('chamadas à API de pranchas', () => {
  it('listarPranchas devolve o JSON da resposta', async () => {
    const lista = [{ id: 1, titulo: 'A', colunas: 2, linhas: 2 }]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(lista)))
    await expect(listarPranchas()).resolves.toEqual(lista)
  })

  it('buscarPrancha chama a URL com o id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ...dtoVazio, id: 7 }))
    vi.stubGlobal('fetch', fetchMock)
    await buscarPrancha(7)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/pranchas/7')
  })

  it('criarPrancha envia POST com o corpo em JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ...dtoVazio, id: 1 }, 201))
    vi.stubGlobal('fetch', fetchMock)
    await criarPrancha(dtoVazio)
    const [url, opcoes] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/pranchas')
    expect(opcoes.method).toBe('POST')
    expect(JSON.parse(opcoes.body)).toEqual(dtoVazio)
  })

  it('atualizarPrancha envia PUT para o id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ...dtoVazio, id: 3 }))
    vi.stubGlobal('fetch', fetchMock)
    await atualizarPrancha(3, dtoVazio)
    const [url, opcoes] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/pranchas/3')
    expect(opcoes.method).toBe('PUT')
  })

  it('excluirPrancha aceita resposta 204 sem corpo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(excluirPrancha(4)).resolves.toBeUndefined()
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE')
  })

  it('lança erro quando a resposta não é bem-sucedida', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })))
    await expect(buscarPrancha(99)).rejects.toThrow('Erro 404')
  })
})

describe('enviarImagem', () => {
  const png = new Blob(['x'], { type: 'image/png' })

  it('envia o arquivo como multipart e devolve id e url', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json({ id: 9, url: '/api/imagens/9' }, 201))
    vi.stubGlobal('fetch', fetchMock)

    const resultado = await enviarImagem(png)

    expect(resultado).toEqual({ id: 9, url: '/api/imagens/9' })
    const [url, opcoes] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/imagens')
    expect(opcoes.body).toBeInstanceOf(FormData)
    expect((opcoes.body as FormData).get('arquivo')).toBeInstanceOf(Blob)
  })

  it('mostra mensagem amigável para imagem inválida (400)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 400 })))
    await expect(enviarImagem(png)).rejects.toThrow('Imagem inválida ou grande demais.')
  })

  it('mostra o código quando o erro é outro', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
    await expect(enviarImagem(png)).rejects.toThrow('Erro 500 ao enviar a imagem.')
  })
})
