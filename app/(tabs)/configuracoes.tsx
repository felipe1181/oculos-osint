import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

const STORAGE_KEY = '@osint_server_config';

interface ServerConfig {
  baseUrl: string;
  isConnected: boolean;
  lastChecked?: Date;
}

export default function ConfiguracoesScreen() {
  const [baseUrl, setBaseUrl] = useState('https://oculos-osint.onrender.com');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  useEffect(() => {
    loadConfig();
    if(isConnected === false && isLoading === false){
      testConnection();
    }
  }, []);

  const loadConfig = async () => {
    try {
      const configStr = await AsyncStorage.getItem(STORAGE_KEY);
      if (configStr) {
        const config: ServerConfig = JSON.parse(configStr);
        setBaseUrl(config.baseUrl);
        setIsConnected(config.isConnected);
        if (config.lastChecked) {
          setLastChecked(new Date(config.lastChecked));
        }
      }
    } catch (error) {
      console.warn('Erro ao carregar configuração:', error);
    }
  };

  const saveConfig = async (config: ServerConfig) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (error) {
      console.warn('Erro ao salvar configuração:', error);
    }
  };

  const testConnection = async () => {
    if (!baseUrl.trim()) {
      Alert.alert('Erro', 'Por favor, digite o endereço do servidor');
      return;
    }

    setIsLoading(true);
    
    try {
      // Garantir que a URL termina com /
      const cleanUrl = baseUrl.trim().replace(/\/$/, '');
   
      // Testar endpoint de health
      const response = await fetch(`${cleanUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // Timeout de 10 segundos
      });
      console.log({response});
      if (response.ok) {
        const healthData = await response.json();
     
        if (healthData.api_keys_configured && healthData.serpapi && healthData.openai) {
          setIsConnected(true);
          const now = new Date();
          setLastChecked(now);
          
          const config: ServerConfig = {
            baseUrl: cleanUrl,
            isConnected: true,
            lastChecked: now,
          };
          
          await saveConfig(config);
          
          Alert.alert(
            'Sucesso! ✅',
            'Servidor conectado e funcionando corretamente!\n\n' +
            '✅ Servidor online\n' +
            '✅ SerpAPI configurada\n' +
            '✅ OpenAI configurada'
          );
        } else {
          setIsConnected(false);
          Alert.alert(
            'Servidor com problemas ⚠️',
            'O servidor está online mas tem problemas de configuração:\n\n' +
            `✅ Servidor: ${response.ok ? 'OK' : 'Erro'}\n` +
            `${healthData.api_keys_configured ? '✅' : '❌'} Chaves configuradas\n` +
            `${healthData.serpapi ? '✅' : '❌'} SerpAPI\n` +
            `${healthData.openai ? '✅' : '❌'} OpenAI`
          );
        }
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.log({error});
      setIsConnected(false);
      
      let errorMessage = 'Não foi possível conectar ao servidor.';
      
      if (error instanceof Error) {
        if (error.message.includes('Network request failed')) {
          errorMessage = 'Erro de rede. Verifique se:\n\n' +
            '• O servidor está rodando\n' +
            '• O endereço está correto\n' +
            '• Você está na mesma rede\n' +
            '• Não há firewall bloqueando';
        } else if (error.message.includes('timeout')) {
          errorMessage = 'Timeout na conexão. O servidor pode estar lento ou inacessível.';
        } else {
          errorMessage = `Erro: ${error.message}`;
        }
      }
      
      Alert.alert('Erro de Conexão ❌', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const clearConfig = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      setBaseUrl('');
      setIsConnected(false);
      setLastChecked(null);
      Alert.alert('Sucesso', 'Configuração limpa!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível limpar a configuração');
    }
  };

  const formatLastChecked = () => {
    if (!lastChecked) return 'Nunca testado';
    
    const now = new Date();
    const diffMs = now.getTime() - lastChecked.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffMinutes < 1) return 'Agora mesmo';
    if (diffMinutes < 60) return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''} atrás`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} hora${diffHours > 1 ? 's' : ''} atrás`;
    
    return lastChecked.toLocaleDateString('pt-BR');
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="p-6">
        <View className="mb-8">
          <Text className="text-2xl font-bold text-gray-900 mb-2">
            🔍 Configurações do Servidor
          </Text>
          <Text className="text-gray-600 text-base leading-6">
            Configure o endereço do servidor Python que executa as buscas OSINT.
          </Text>
        </View>

        {/* Status da Conexão */}
        <View className="mb-6 p-4 rounded-lg border-2" style={{
          borderColor: isConnected ? '#10B981' : '#EF4444',
          backgroundColor: isConnected ? '#F0FDF4' : '#FEF2F2'
        }}>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-lg font-semibold" style={{
              color: isConnected ? '#059669' : '#DC2626'
            }}>
              {isConnected ? '✅ Conectado' : '❌ Desconectado'}
            </Text>
            <Text className="text-sm" style={{
              color: isConnected ? '#059669' : '#DC2626'
            }}>
              {formatLastChecked()}
            </Text>
          </View>
          {isConnected && baseUrl && (
            <Text className="text-sm text-gray-600">
              🌐 {baseUrl}
            </Text>
          )}
        </View>

        {/* Configuração do Servidor */}
        <View className="mb-6">
          <Text className="text-lg font-semibold text-gray-900 mb-3">
            Endereço do Servidor
          </Text>
          
          <View className="mb-4">
            <TextInput
              className="border-2 border-gray-300 rounded-lg px-4 py-3 text-base"
              placeholder="http://192.168.1.100:8000"
              placeholderTextColor="#9CA3AF"
              value={baseUrl}
              onChangeText={setBaseUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={{ fontFamily: 'monospace' }}
            />
            <Text className="text-sm text-gray-500 mt-2">
              💡 Exemplo: http://192.168.1.100:8000
            </Text>
          </View>

          <TouchableOpacity
            className={`rounded-lg px-6 py-4 ${isLoading ? 'bg-gray-400' : 'bg-blue-600'}`}
            onPress={testConnection}
            disabled={isLoading}
          >
            <Text className="text-white text-center text-base font-semibold">
              {isLoading ? '🔄 Testando...' : '🧪 Testar Conexão'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Instruções */}
        <View className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <Text className="text-lg font-semibold text-blue-900 mb-3">
            📚 Como configurar:
          </Text>
          <Text className="text-blue-800 text-sm leading-6">
            1. Inicie o servidor Python na pasta server/{'\n'}
            2. Execute: python start.py{'\n'}
            3. Copie o endereço que aparece no console{'\n'}
            4. Cole aqui e teste a conexão{'\n'}
            5. Pronto! O app usará o servidor para buscas
          </Text>
        </View>

        {/* Informações Técnicas */}
        <View className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <Text className="text-lg font-semibold text-gray-900 mb-3">
            ℹ️ Informações:
          </Text>
          <Text className="text-gray-700 text-sm leading-6">
            • O servidor deve estar na mesma rede{'\n'}
            • Certifique-se de que a porta está liberada{'\n'}
            • O servidor precisa das chaves SerpAPI e OpenAI{'\n'}
            • Use HTTP para rede local (não HTTPS)
          </Text>
        </View>

        {/* Botão de limpar */}
        {baseUrl.trim() && (
          <TouchableOpacity
            className="border-2 border-red-300 rounded-lg px-6 py-4"
            onPress={clearConfig}
          >
            <Text className="text-red-600 text-center text-base font-semibold">
              🗑️ Limpar Configuração
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}
