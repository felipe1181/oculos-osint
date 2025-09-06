#!/usr/bin/env python3
"""
Servidor FastAPI que replica a funcionalidade do faceService.py
Executa busca OSINT através de uma API REST
"""

import os
import sys
import json
import socket
import asyncio
import logging
import argparse
import requests
import re
import base64
import unicodedata
import random
import aiohttp
from typing import List, Dict, Optional
from openai import OpenAI
from serpapi import GoogleSearch
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Carregar variáveis de ambiente
load_dotenv()

# Configurações
SERPAPI_API_KEY = os.getenv("SERPAPI_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
UNIPILE_DSN = os.getenv("UNIPILE_DSN", "")
UNIPILE_API_KEY = os.getenv("UNIPILE_API_KEY", "")
UNIPILE_ACCOUNT_ID = os.getenv("UNIPILE_ACCOUNT_ID", "")

# Configurações do servidor
SERVER_HOST = os.getenv("HOST", "0.0.0.0")
SERVER_PORT = int(os.getenv("PORT", "8000"))

if not SERPAPI_API_KEY or not OPENAI_API_KEY:
    print("❌ Erro: SERPAPI_API_KEY e OPENAI_API_KEY são obrigatórias!")
    sys.exit(1)

# Cliente OpenAI
client = OpenAI(api_key=OPENAI_API_KEY)

# Constantes
SPECIAL_SITES = ["linkedin.com"]
MAX_CHARS_PER_PAGE = 8000
CONTEXT_WINDOW = 2000
ESCAVADOR_URL = "escavador.com"

# Configurar logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

# FastAPI app
app = FastAPI(
    title="Óculos OSINT API",
    description="Servidor de busca OSINT através de imagens",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permitir todas as origens para desenvolvimento
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================== FUNÇÕES DO FACESERVICE.PY ====================

def buscar_imagem_serpapi(image_url: str) -> dict:
    """Busca reversa de imagem usando SerpAPI"""
    params = {
        "engine": "google_reverse_image",
        "api_key": SERPAPI_API_KEY,
        "image_url": image_url
    }
    response = requests.get("https://serpapi.com/search", params=params)
    if response.status_code != 200:
        raise HTTPException(status_code=400, detail=f"Erro na busca reversa: {response.status_code}")
    
    data = response.json()
    if "error" in data:
        raise HTTPException(status_code=400, detail=f"SerpAPI Error: {data['error']}")
    
    return data


def extrair_titulos(data: dict) -> List[str]:
    """Extrai títulos dos resultados da busca reversa"""
    titulos = []
    for result in data.get("image_results", []):
        title = result.get("title")
        if title:
            titulos.append(title)
    return titulos


def extrair_nomes(textos: List[str]) -> List[str]:
    """
    Extrai nomes dos títulos usando regex
    Replica EXATAMENTE: extrair_nomes() do faceService.py
    """
    nomes = []
    # Replicar exatamente o padrão do faceService.py
    padrao = r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,})'  # nomes com pelo menos 2 palavras com iniciais maiúsculas
    
    for texto in textos:
        encontrados = re.findall(padrao, texto)
        nomes.extend(encontrados)
    
    # Remover duplicados (exatamente como no original)
    nomes_unicos = list(set(nomes))
    
    logging.info(f"📝 Nomes extraídos: {nomes_unicos}")
    return nomes_unicos


def validar_nome_ia(candidatos: List[str], titulos: List[str]) -> str:
    """
    Valida nome usando OpenAI
    Replica EXATAMENTE: validar_nome_ia() do faceService.py
    """
    prompt = f"""
    Aqui estão alguns nomes extraídos: {candidatos}
    E aqui estão os títulos associados: {titulos}

    Qual desses nomes parece ser o nome mais provável e correto para a pessoa da imagem? Apenas responda com o nome.
    """
    resposta = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=50,
        temperature=0
    )
    nome = resposta.choices[0].message.content.strip()
    logging.info(f"🤖 Nome validado pela IA: {nome}")
    return nome


# ==================== FUNÇÕES DO PEOPLE_INFO.PY ====================

def _normalize(text: str) -> str:
    """Remove acentuação e converte para minúsculas"""
    return (
        unicodedata.normalize("NFD", text)
        .encode("ascii", "ignore")
        .decode()
        .lower()
    )


def search_urls(name: str, top_n: int) -> List[str]:
    """Busca URLs relacionadas ao nome"""
    params = {
        "engine": "google",
        "q": f'"{name}"',
        "api_key": SERPAPI_API_KEY,
        "num": top_n,
        "google_domain": "google.com",
        "hl": "en",
        "gl": "us",
        "device": "desktop",
    }
    
    try:
        results = GoogleSearch(params).get_dict()
        
        if "error" in results:
            raise HTTPException(status_code=400, detail=f"SerpAPI Error: {results['error']}")
        
        urls = []
        if "organic_results" in results:
            urls = [item["link"] for item in results["organic_results"][:top_n] 
                   if item.get("link") and item["link"].startswith("http")]
        
        # Busca direcionada para sites específicos (LinkedIn)
        for site in SPECIAL_SITES:
            if len(urls) >= top_n:
                break
                
            extra_params = {
                "engine": "google",
                "q": f'"{name}" site:{site}',
                "api_key": SERPAPI_API_KEY,
                "num": 3,
                "google_domain": "google.com",
                "hl": "en",
                "gl": "us",
                "device": "desktop",
            }
            
            try:
                extra_results = GoogleSearch(extra_params).get_dict()
                if "organic_results" in extra_results:
                    for item in extra_results["organic_results"]:
                        link = item.get("link")
                        if link and link not in urls and link.startswith("http"):
                            urls.append(link)
                            if len(urls) >= top_n:
                                break
            except Exception as e:
                logging.warning(f"Falha na busca para site {site}: {e}")
        
        logging.info(f"🔗 {len(urls)} URLs válidas encontradas")
        return urls[:top_n]
    
    except Exception as e:
        logging.error(f"Erro na busca de URLs: {e}")
        raise HTTPException(status_code=500, detail=f"Erro na busca de URLs: {str(e)}")


async def fetch_html(session: aiohttp.ClientSession, url: str, timeout: int = 20) -> str:
    """Faz download do HTML de uma URL"""
    user_agents = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3.1 Safari/605.1.15",
    ]

    # Headers específicos para o Escavador
    if ESCAVADOR_URL in url.lower():
        headers = {
            "User-Agent": random.choice(user_agents),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
            "Accept-Encoding": "gzip, deflate, br",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Sec-Ch-Ua": '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Ch-Ua-Platform": '"Windows"',
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
            "Upgrade-Insecure-Requests": "1",
            "Referer": "https://www.google.com/",
            "DNT": "1",
        }
    else:
        headers = {
            "User-Agent": random.choice(user_agents),
            "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Cache-Control": "no-cache",
        }

    try:
        async with session.get(
            url,
            timeout=timeout,
            headers=headers,
            allow_redirects=True,
            ssl=True,
        ) as resp:
            logging.debug(f"{url} -> HTTP {resp.status}")
            if resp.status != 200:
                return f"<!-- HTTP {resp.status} -->"

            content_type = resp.headers.get("Content-Type", "").lower()
            if "text" in content_type or "html" in content_type:
                return await resp.text(errors="ignore")
            else:
                # Conteúdo binário – devolver base64
                raw = await resp.read()
                b64 = base64.b64encode(raw).decode()
                return f"data:{content_type};base64,{b64}"
    except Exception as e:
        logging.warning(f"Falha ao baixar {url}: {e}")
        return f"<!-- erro: {e} -->"


async def download_htmls(urls: List[str]) -> Dict[str, str]:
    """Faz download do HTML das URLs"""
    timeout = aiohttp.ClientTimeout(total=30)
    connector = aiohttp.TCPConnector(limit=10, ssl=False)
    
    async with aiohttp.ClientSession(connector=connector, timeout=timeout) as session:
        tasks = [fetch_html(session, url) for url in urls]
        htmls = await asyncio.gather(*tasks)
    
    return dict(zip(urls, htmls))


def is_valid_html(content: str) -> bool:
    """Verifica se o conteúdo é HTML válido"""
    if not content:
        return False
    if content.startswith("data:"):
        return False
    if content.startswith("<!--"):
        return False
    return "<html" in content.lower()


def build_page_prompt(nome: str, html_snippet: str, is_escavador: bool) -> str:
    """Constroi prompt para análise de página individual"""
    prompt = f'Extraia apenas as informações relevantes sobre "{nome}" do seguinte HTML. '
    
    if is_escavador:
        prompt += """Este é um perfil do Escavador. Extraia e organize TODAS as informações disponíveis, incluindo mas não limitado a:
- Formação acadêmica (instituição, curso, grau, datas)
- Atuação profissional (cargos, empresas, datas de início/fim)
- Localização e dados demográficos
- Idiomas e certificações
- Publicações, patentes, projetos
- Prêmios e reconhecimentos
- Processos e documentos públicos
- Datas importantes (nascimento, formatura, etc)
- Vínculos institucionais e profissionais
Organize as informações por categoria e mantenha todas as datas encontradas. """
    
    prompt += "Ignore informações irrelevantes ou sobre outras pessoas. "
    
    if not is_escavador:
        prompt += 'Se não encontrar NENHUMA das informações acima, responda "Nenhuma informação relevante encontrada."'
    else:
        prompt += 'Liste "Não encontrado" para categorias sem informação.'
    
    prompt += f"\n\n{html_snippet}\n---"
    
    return prompt


def build_prompt(name: str, pages: List[Dict[str, str]]) -> str:
    """Constroi prompt principal para resumo"""
    intro = (
        "Você é um assistente que extrai informações biográficas.\n" +
        f'Seu objetivo é reunir fatos sobre "{name}". Procure especialmente: formação acadêmica, trajetória profissional, publicações (artigos, livros, projetos), prêmios, posições (atuais e passadas com datas), datas importantes (ex.: data de nascimento), emails de contato, links de redes sociais e outros detalhes pessoais relevantes. Se artigos ou reportagens mencionarem colegas, inclua seus nomes. Se a pessoa possuir redes sociais encontradas, cite-as na resposta.\n' +
        "Ignore informações irrelevantes, propaganda, ofertas comerciais ou dados sobre homônimos.\n" +
        "Com base no HTML de várias páginas fornecido abaixo, produza um único resumo biográfico conciso em português (máx. 10 frases).\n" +
        "Este resumo deve ser o mais completo possível, combinando informações de todas as fontes (LinkedIn e demais URLs).\n" +
        "Se existirem emails ou data de aniversário, inclua-os.\n" +
        "---\n"
    )

    pieces = []
    for page in pages:
        html_content = page["html"]
        
        if len(html_content) > MAX_CHARS_PER_PAGE:
            # Se o HTML for muito longo, tentar pegar contexto ao redor do nome
            norm_name = _normalize(name)
            norm_html = _normalize(html_content)
            
            try:
                idx = norm_html.index(norm_name)
                start = max(0, idx - CONTEXT_WINDOW)
                end = min(len(html_content), idx + len(norm_name) + CONTEXT_WINDOW)
                context_snippet = html_content[start:end]
                html_content = (
                    f"[... trecho de HTML em torno de '{name}' ...]\n" +
                    f"{context_snippet}\n" +
                    f"[... fim do trecho ...]"
                )
            except ValueError:
                html_content = html_content[:MAX_CHARS_PER_PAGE] + " [...HTML truncado...]"
        
        pieces.append(f"URL: {page['url']}\nHTML:\n{html_content}\n---")

    return intro + "\n".join(pieces)


def summarise_with_openai(prompt: str) -> str:
    """Faz resumo usando OpenAI"""
    try:
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            temperature=0.3,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1000,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        logging.warning(f"Falha na chamada OpenAI: {e}")
        return f"[erro OpenAI: {e}]"


# ==================== ENDPOINTS DA API ====================

@app.get("/")
async def root():
    """Endpoint de status da API"""
    return {
        "message": "🔍 Óculos OSINT API",
        "version": "1.0.0",
        "status": "online"
    }


@app.get("/health")
async def health_check():
    """Verifica se as APIs estão funcionando"""
    health_status = {
        "serpapi": False,
        "openai": False,
        "api_keys_configured": False
    }
    
    # Verificar se as chaves estão configuradas
    if SERPAPI_API_KEY and OPENAI_API_KEY:
        health_status["api_keys_configured"] = True
        
        # Testar SerpAPI
        try:
            test_data = buscar_imagem_serpapi("https://i.imgur.com/MYJBrau.jpeg")
            if "image_results" in test_data:
                health_status["serpapi"] = True
        except:
            pass
        
        # Testar OpenAI
        try:
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": "Responda apenas: OK"}],
                max_tokens=5
            )
            if resp.choices[0].message.content.strip():
                health_status["openai"] = True
        except:
            pass
    
    return health_status


@app.get("/test-faceservice")
async def test_faceservice():
    """
    Endpoint de teste que replica EXATAMENTE o comportamento do faceService.py
    Usa a imagem de exemplo do script original
    """
    # IMAGE_URL do faceService.py original
    IMAGE_URL = "https://i.imgur.com/MYJBrau.jpeg"
    
    try:
        logging.info("🧪 Executando teste equivalente ao faceService.py")
        
        # Replicar exatamente o main() do faceService.py
        data = buscar_imagem_serpapi(IMAGE_URL)
        titulos = extrair_titulos(data)

        if not titulos:
            return {"error": "Nenhum título encontrado na busca reversa."}

        nomes = extrair_nomes(titulos)

        if not nomes:
            return {"error": "Nenhum nome extraído dos títulos."}

        nome_valido = validar_nome_ia(nomes, titulos)
        
        return {
            "status": "success",
            "message": f"Nome validado pela IA: {nome_valido}",
            "nome_validado": nome_valido,
            "titulos_encontrados": len(titulos),
            "nomes_candidatos": nomes,
            "titulos": titulos[:5]  # Primeiros 5 títulos para debug
        }
        
    except Exception as e:
        logging.error(f"❌ Erro no teste faceService: {e}")
        return {"error": f"Erro no teste: {str(e)}"}


@app.get("/osint")
async def search_person_by_image(
    image_url: str = Query(..., description="URL da imagem para busca reversa")
):
    """
    Endpoint principal que replica EXATAMENTE o fluxo do main() do faceService.py
    
    Parâmetros:
    - image_url: URL da imagem para fazer busca reversa
    
    Retorna:
    - nome: Nome validado da pessoa
    - urls: Lista de URLs encontradas  
    - entendimento_por_url: Análise individual de cada URL
    - resumo_final: Resumo biográfico completo
    """
    try:
        logging.info(f"🔍 Iniciando busca OSINT para imagem: {image_url}")
        
        # 1. Busca reversa de imagem (replicando faceService.py)
        data = buscar_imagem_serpapi(image_url)
        
        # 2. Extrair títulos (replicando faceService.py)
        titulos = extrair_titulos(data)
        
        # 3. Verificar títulos (exatamente como no faceService.py)
        if not titulos:
            raise HTTPException(status_code=404, detail="Nenhum título encontrado na busca reversa.")
        
        logging.info(f"📝 {len(titulos)} títulos encontrados")
        
        # 4. Extrair nomes (replicando faceService.py)
        nomes = extrair_nomes(titulos)
        
        # 5. Verificar nomes (exatamente como no faceService.py)
        if not nomes:
            raise HTTPException(status_code=404, detail="Nenhum nome extraído dos títulos.")
        
        logging.info(f"👤 Nomes candidatos encontrados: {nomes}")
        
        # 6. Validar nome com IA (replicando faceService.py)
        nome_valido = validar_nome_ia(nomes, titulos)
        logging.info(f"Nome validado pela IA: {nome_valido}")
        
        # 7. Buscar informações detalhadas (equivalente ao people_info.py)
        logging.info(f"🔎 Buscando informações para: {nome_valido}")
        urls = search_urls(nome_valido, 10)
        
        if not urls:
            raise HTTPException(status_code=404, detail="Nenhuma URL encontrada.")
        
        logging.info(f"🔗 {len(urls)} URLs encontradas")
        
        # 8. Fazer download do HTML das páginas
        logging.info(f"📥 Iniciando download de {len(urls)} URLs...")
        html_map = await download_htmls(urls)
        
        # 9. Filtrar apenas HTML válido
        pages = [
            {"url": url, "html": html}
            for url, html in html_map.items()
            if is_valid_html(html)
        ]
        
        logging.info(f"📄 {len(pages)} páginas HTML válidas processadas")
        
        # 10. Processar cada página individualmente
        entendimento_por_url = {}
        
        for page in pages:
            logging.info(f"🔍 Processando: {page['url']}")
            html_snippet = page["html"]
            is_escavador = ESCAVADOR_URL in page["url"]
            
            # Se o HTML for muito longo, usar contexto ao redor do nome
            if len(html_snippet) > MAX_CHARS_PER_PAGE and not is_escavador:
                norm_name = _normalize(nome_valido)
                norm_html = _normalize(html_snippet)
                
                try:
                    idx = norm_html.index(norm_name)
                    start = max(0, idx - CONTEXT_WINDOW)
                    end = min(len(html_snippet), idx + len(norm_name) + CONTEXT_WINDOW)
                    html_snippet = f"[... trecho de HTML em torno de '{nome_valido}' ...]\n{html_snippet[start:end]}\n[... fim do trecho ...]"
                except ValueError:
                    html_snippet = html_snippet[:MAX_CHARS_PER_PAGE] + " [...HTML truncado...]"
            
            page_prompt = build_page_prompt(nome_valido, html_snippet, is_escavador)
            page_summary = summarise_with_openai(page_prompt)
            entendimento_por_url[page["url"]] = page_summary
        
        # 11. Gerar resumo final
        prompt = build_prompt(nome_valido, pages)
        resumo_final = summarise_with_openai(prompt)
        
        # 12. Retornar resultado estruturado (modo --simplified do people_info.py)
        resultado = {
            "nome": nome_valido,
            "urls": urls,
            "entendimento_por_url": entendimento_por_url,
            "resumo_final": resumo_final
        }
        
        logging.info(f"✅ Busca OSINT concluída com sucesso para: {nome_valido}")
        return resultado
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"❌ Erro na busca OSINT: {e}")
        raise HTTPException(status_code=500, detail=f"Erro interno do servidor: {str(e)}")


def get_local_ip():
    """Obtém o IP local da máquina na rede local"""
    import subprocess
    import re
    
    try:
        # Método 1: Usar ifconfig para encontrar IP da rede local
        result = subprocess.run(['ifconfig'], capture_output=True, text=True)
        output = result.stdout
        
        # Procurar por IPs de rede local (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
        local_patterns = [
            r'inet (192\.168\.\d+\.\d+)',  # 192.168.x.x
            r'inet (10\.\d+\.\d+\.\d+)',   # 10.x.x.x
            r'inet (172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+)'  # 172.16-31.x.x
        ]
        
        for pattern in local_patterns:
            matches = re.findall(pattern, output)
            if matches:
                # Retornar o primeiro IP de rede local encontrado
                return matches[0]
        
        # Método 2: Fallback usando socket (método original)
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        
        # Verificar se é um IP de rede local
        if (local_ip.startswith('192.168.') or 
            local_ip.startswith('10.') or 
            any(local_ip.startswith(f'172.{i}.') for i in range(16, 32))):
            return local_ip
        
        # Método 3: Tentar hostname
        import socket
        hostname = socket.gethostname()
        local_ip = socket.gethostbyname(hostname)
        
        if not local_ip.startswith('127.'):
            return local_ip
            
    except Exception as e:
        print(f"⚠️ Erro ao detectar IP local: {e}")
    
    # Fallback final
    return "127.0.0.1"


if __name__ == "__main__":
    import uvicorn
    
    parser = argparse.ArgumentParser(description="Servidor Óculos OSINT API")
    parser.add_argument("--host", default=SERVER_HOST, help=f"Host do servidor (padrão: {SERVER_HOST})")
    parser.add_argument("--port", type=int, default=SERVER_PORT, help=f"Porta do servidor (padrão: {SERVER_PORT})")
    parser.add_argument("--reload", action="store_true", help="Ativar reload automático")
    args = parser.parse_args()
    
    local_ip = get_local_ip()
    
    print("\n" + "="*60)
    print("🔍 ÓCULOS OSINT API - SERVIDOR INICIADO")
    print("="*60)
    print(f"⚙️ Configuração (.env):")
    print(f"   HOST: {SERVER_HOST}")
    print(f"   PORT: {SERVER_PORT}")
    print("="*60)
    print(f"🌐 Servidor local: http://localhost:{args.port}")
    print(f"🌐 Servidor na rede: http://{local_ip}:{args.port}")
    print(f"📚 Documentação: http://{local_ip}:{args.port}/docs")
    print(f"❤️ Health Check: http://{local_ip}:{args.port}/health")
    print("="*60)
    print(f"📱 CONFIGURE NO APP: http://{local_ip}:{args.port}")
    print("="*60)
    print("Pressione Ctrl+C para parar o servidor\n")
    
    uvicorn.run(
        "main:app",
        host=args.host,
        port=args.port,
        reload=args.reload,
        log_level="info"
    )
