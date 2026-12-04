# Plataforma web de CAA com pictogramas para a AMA de Jaraguá do Sul

[![CI](https://github.com/goechsler603/tcc-caa/actions/workflows/ci.yml/badge.svg)](https://github.com/goechsler603/tcc-caa/actions/workflows/ci.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=goechsler603_tcc-caa&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=goechsler603_tcc-caa)

Plataforma web para criar, salvar, imprimir e exportar em PDF **pranchas de Comunicação Aumentativa e Alternativa (CAA)**
com pictogramas, baseada no método PECS. Une o acervo do [ARASAAC](https://arasaac.org) a um editor de pranchas,
em parceria com a **Associação de Amigos do Autista (AMA)** de Jaraguá do Sul.
Projeto de TCC / PAC extensionista do curso de Engenharia de Software da Católica de Santa Catarina.

**Sistema no ar:** https://caaama.duckdns.org · **Vídeo de demonstração:** https://youtu.be/uhNEMlx3Phg ·
**Pôster:** [PDF A0](docs/poster/Poster_CAA_AMA_A0.pdf)

![Tela principal: prancha em edição](<img width="816" height="447" alt="prancha" src="https://github.com/user-attachments/assets/ea1538ab-a35b-4454-814e-32057659b3b0" />
)

## Sobre o projeto

Pessoas com Transtorno do Espectro Autista (TEA) podem ter a fala limitada. A CAA usa pictogramas para expressar
necessidades, emoções e desejos. Na AMA, as pranchas dependiam de duas ferramentas separadas: o ARASAAC (acervo amplo,
sem editor de pranchas) e o Picto4Me (editor, mas com acervo menor e busca menos intuitiva).
Esta plataforma reúne as duas coisas: a profissional busca o pictograma, monta a grade, personaliza e
salva, imprime ou baixa a prancha em PDF, tudo em um só lugar.

## Funcionalidades

- Busca de pictogramas do ARASAAC em português e envio de imagens próprias (PNG, até 3 MB)
- Prancha com número de **linhas e colunas à escolha**
- Texto, alinhamento (horizontal e vertical) e cores de **fonte (preta ou branca), borda e fundo** em cada célula
- **Arrastar** pictogramas para trocar de lugar na prancha
- Salvar, abrir e excluir pranchas, com acesso por **login**
- **Impressão** (A4, retrato ou paisagem) e **exportação em PDF**

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, jsPDF |
| Backend | Java 17, Spring Boot 4, Spring Data JPA, Spring Security (sessão em cookie + proteção CSRF), Bean Validation |
| Dados | PostgreSQL 16, Flyway (migrações) |
| Infraestrutura | Docker Compose, Caddy (HTTPS automático), VPS Linux |
| Qualidade | JUnit 5, Mockito, Testcontainers, Vitest, Testing Library, JaCoCo, GitHub Actions, SonarCloud |

## Arquitetura

```mermaid
flowchart LR
  N["Navegador<br/>React + TypeScript"] -->|HTTPS| C["Caddy<br/>HTTPS + proxy /api"]
  C -->|serve o frontend| N
  C -->|/api| B["Spring Boot<br/>API REST + Spring Security"]
  B --> D[("PostgreSQL 16<br/>Flyway")]
  B -->|busca de pictogramas| A["API ARASAAC"]
```

Principais decisões:

| Decisão | Motivo |
| --- | --- |
| Sessão em cookie (HttpOnly, SameSite Lax) + CSRF, em vez de JWT | Aplicação web com um único frontend: a sessão é mais simples e o token não fica acessível ao JavaScript |
| Tabela `celula_prancha` separada | Cada célula guarda prancha, linha e coluna, com `UNIQUE(prancha_id, linha, coluna)` e remoção em cascata |
| DTOs (`record`) na API | Não expõe as entidades do banco, valida a entrada e evita referência circular entre prancha e célula |
| Flyway com `ddl-auto: validate` | O esquema do banco é versionado e reproduzível |
| PDF gerado no navegador (jsPDF) | Não sobrecarrega o servidor e funciona com as imagens da prancha |
| Caddy na frente de tudo | HTTPS automático (Let's Encrypt); só as portas 80 e 443 ficam abertas |

## Como rodar localmente

**Pré-requisitos:** Java 17, Node.js 22 ou superior e Docker.

1. Copie `.env.example` para `.env` (os valores padrão já combinam com o `application.yml`).
2. Suba o banco, na raiz do projeto:
   ```bash
   docker compose up -d
   ```
3. Suba o backend, na pasta `backend`. O usuário inicial é criado na primeira execução; defina a senha (mínimo de
   8 caracteres) ou use a senha gerada, que aparece no log:
   ```bash
   # Linux / macOS
   APP_ADMIN_SENHA=minhasenha123 ./mvnw spring-boot:run

   # Windows (PowerShell)
   $env:APP_ADMIN_SENHA="minhasenha123"; .\mvnw.cmd spring-boot:run
   ```
4. Suba o frontend, na pasta `frontend`:
   ```bash
   npm install
   npm run dev
   ```
5. Abra http://localhost:5173 e entre com o usuário `admin` e a senha definida (o login padrão é `admin`;
   para mudar, use `APP_ADMIN_LOGIN`).

## Testes e qualidade

```bash
# Backend (precisa do Docker aberto: o Testcontainers sobe um PostgreSQL de teste)
cd backend && ./mvnw verify          # o build falha se a cobertura de linhas ficar abaixo de 75%
# Relatório: backend/target/site/jacoco/index.html

# Frontend
cd frontend && npm test              # roda os testes
cd frontend && npm run test:cobertura   # testes + relatório em frontend/coverage/index.html
```

| Indicador | Resultado |
| --- | --- |
| Cobertura de linhas do backend (JaCoCo) | ~95% (meta do curso: 75%) |
| Cobertura de linhas do frontend (Vitest) | ~57% (meta do curso: 25%) |
| Quality Gate (SonarCloud) | Passed |
| Nota de segurança (SonarCloud) | A, sem vulnerabilidades |
| Código duplicado (SonarCloud) | 0,0% |

A cada push e a cada pull request para a `master`, o **GitHub Actions** compila, roda os testes, confere a cobertura e
envia a análise ao SonarCloud ([workflow](.github/workflows/ci.yml)).

## API

| Método e rota | Descrição |
| --- | --- |
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/sessao` | Entrar, sair e consultar a sessão |
| `GET /api/pranchas` · `POST /api/pranchas` | Listar e criar pranchas |
| `GET /api/pranchas/{id}` · `PUT` · `DELETE` | Abrir, atualizar e excluir uma prancha |
| `GET /api/pictogramas?busca=casa` | Buscar pictogramas no ARASAAC |
| `GET /api/pictogramas/{id}/imagem` | Imagem de um pictograma (passa pelo backend) |
| `POST /api/imagens` · `GET /api/imagens/{id}` | Enviar e obter imagens do usuário |
| `GET /api/health` | Verificação de saúde |

## Deploy

Produção em VPS Linux com Docker Compose (Caddy + Spring Boot + PostgreSQL). Passo a passo, variáveis e solução de
problemas em [docs/DEPLOY.md](docs/DEPLOY.md). O modelo das variáveis está em
[`.env.prod.example`](.env.prod.example); o arquivo `.env.prod` real **nunca** vai para o Git.

## Documentação

- [Wiki do projeto](https://github.com/goechsler603/tcc-caa/wiki): requisitos, casos de uso, arquitetura (C4) e deploy
- [Guia de deploy](docs/DEPLOY.md)

## Estrutura do repositório

```
.
├── backend/              # API Spring Boot (código, migrações Flyway e testes)
├── frontend/             # Aplicação React + TypeScript
├── docs/                 # Guia de deploy, pôster e imagens
├── .github/workflows/    # Pipeline de CI (GitHub Actions)
├── docker-compose.yml        # Banco de dados para desenvolvimento
└── docker-compose.prod.yml   # Produção (Caddy + backend + banco)
```

## Próximos passos

- Validar o uso com a equipe da AMA
- Criar a área de arquivos digitais de cada usuário
- Preenchimento automático da cor de cada pictograma
- Integrar o Keycloak para que mais usuários possam acessar a plataforma

## Créditos e licença

- **Pictogramas:** [ARASAAC](https://arasaac.org), autor Sergio Palao, propriedade do Governo de Aragão, licença
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- **Parceria:** Associação de Amigos do Autista (AMA), Jaraguá do Sul.
- **Autor:** Guilherme Oechsler · guilherme.oechsler@catolicasc.edu.br · Católica de Santa Catarina.
- **Uso:** projeto acadêmico, para fins não comerciais.
