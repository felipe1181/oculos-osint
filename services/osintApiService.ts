// Serviço OSINT que utiliza a API do servidor Python
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@osint_server_config';

export interface PersonInfo {
  nome: string;
  urls: string[];
  entendimento_por_url: Record<string, string>;
  resumo_final: string;
}

interface ServerConfig {
  baseUrl: string;
  isConnected: boolean;
  lastChecked?: Date;
}

class OsintApiService {
  private baseUrl: string | null = null;

  /**
   * Carrega a configuração do servidor do storage
   */
  private async loadServerConfig(): Promise<string> {
    try {
      const configStr = await AsyncStorage.getItem(STORAGE_KEY);
      if (!configStr) {
        throw new Error('Servidor não configurado. Vá até Configurações para configurar o servidor.');
      }

      const config: ServerConfig = JSON.parse(configStr);
      
      if (!config.baseUrl) {
        throw new Error('Endereço do servidor não configurado.');
      }

      if (!config.isConnected) {
        throw new Error('Servidor está desconectado. Teste a conexão nas Configurações.');
      }

      this.baseUrl = config.baseUrl.replace(/\/$/, ''); // Remove trailing slash
      return this.baseUrl;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Erro ao carregar configuração do servidor.');
    }
  }

  /**
   * Testa se o servidor está acessível
   */
  async testConnection(): Promise<boolean> {
    try {
      const baseUrl = await this.loadServerConfig();
      
      const response = await fetch(`${baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return false;
      }

      const healthData = await response.json();
      return healthData.api_keys_configured && healthData.serpapi && healthData.openai;
    } catch (error) {
      console.warn('Erro ao testar conexão com servidor:', error);
      return false;
    }
  }

  /**
   * Busca informações de uma pessoa através de uma imagem usando a API do servidor
   */
  async searchPersonByImage(imageUrl: string): Promise<PersonInfo> {
    try {
      console.log('🔍 Iniciando busca OSINT via API do servidor...');
      console.log('📸 Imagem:', imageUrl);
      
      // Carregar configuração do servidor
      const baseUrl = await this.loadServerConfig();
      console.log('🌐 Servidor:', baseUrl);
      
      // Testar conexão primeiro
      const isConnected = await this.testConnection();
      if (!isConnected) {
        throw new Error('Servidor não está respondendo ou não está configurado corretamente. Verifique as configurações.');
      }

      // Fazer requisição para a API
      const url = `${baseUrl}/osint?image_url=${encodeURIComponent(imageUrl)}`;
      console.log('📡 Fazendo requisição para:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        let errorMessage = `Erro HTTP ${response.status}`;
        
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch {
          errorMessage = `${errorMessage}: ${response.statusText}`;
        }
        
        throw new Error(errorMessage);
      }

      const result: PersonInfo = await response.json();
      
      console.log('✅ Busca OSINT concluída via API');
      console.log('👤 Nome encontrado:', result.nome);
      console.log('🔗 URLs encontradas:', result.urls.length);
      
      return result;
      
    } catch (error) {
      console.error('❌ Erro na busca OSINT via API:', error);
      
      if (error instanceof Error) {
        // Melhorar mensagens de erro para o usuário
        let userMessage = error.message;
        
        if (error.message.includes('Network request failed')) {
          userMessage = 'Erro de rede. Verifique se o servidor está rodando e acessível.';
        } else if (error.message.includes('timeout')) {
          userMessage = 'Timeout na requisição. O servidor pode estar sobrecarregado.';
        } else if (error.message.includes('404')) {
          userMessage = 'Nenhuma informação encontrada para esta imagem.';
        } else if (error.message.includes('400')) {
          userMessage = 'Erro na requisição. Verifique se a URL da imagem está correta.';
        } else if (error.message.includes('500')) {
          userMessage = 'Erro interno do servidor. Verifique os logs do servidor.';
        }
        
        throw new Error(userMessage);
      }
      
      throw new Error('Erro desconhecido ao fazer busca OSINT');
    }
  }

  /**
   * Obtém o status do servidor
   */
  async getServerStatus(): Promise<{
    online: boolean;
    baseUrl: string | null;
    health?: any;
  }> {
    try {
      const baseUrl = await this.loadServerConfig();
      
      const response = await fetch(`${baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const health = await response.json();
        return {
          online: true,
          baseUrl,
          health,
        };
      } else {
        return {
          online: false,
          baseUrl,
        };
      }
    } catch (error) {
      return {
        online: false,
        baseUrl: this.baseUrl,
      };
    }
  }
}

// Factory function para criar instância do serviço
export const createOsintApiService = (): OsintApiService => {
  return new OsintApiService();
};

// Hook para usar o serviço no React
export const useOsintApiService = () => {
  return createOsintApiService();
};
