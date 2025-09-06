import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AboutScreen() {
  const openLink = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error('Erro ao abrir link:', error);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View className="bg-white dark:bg-gray-800 px-6 py-8 items-center border-b border-gray-200 dark:border-gray-700">
          <Image
            source={require('@/assets/images/icon.png')}
            className="w-24 h-24 mb-4"
            contentFit="contain"
          />
          <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Óculos
          </Text>
          <Text className="text-lg text-blue-600 dark:text-blue-400 font-medium">
            OSINT Intelligence Platform
          </Text>
          <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
            Versão 1.0.0
          </Text>
        </View>

        {/* What is OSINT */}
        <View className="bg-white dark:bg-gray-800 px-6 py-6 mt-2">
          <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            🔍 O que é OSINT?
          </Text>
          <Text className="text-gray-700 dark:text-gray-300 leading-6 mb-4">
            OSINT (Open Source Intelligence) é a prática de coletar informações de fontes públicas e disponíveis. 
            Utilizamos técnicas avançadas de engenharia reversa de imagens para identificar pessoas e 
            buscar informações públicas disponíveis na internet.
          </Text>
          <View className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl">
            <Text className="text-blue-800 dark:text-blue-200 text-sm font-medium">
              ⚖️ Todas as informações coletadas são de fontes públicas e legalmente acessíveis.
            </Text>
          </View>
        </View>

        {/* Privacy Notice */}
        <View className="bg-yellow-50 dark:bg-yellow-900/30 mx-6 p-4 rounded-xl mt-4">
          <View className="flex-row items-start">
            <Ionicons name="warning" size={20} color="#F59E0B" className="mr-3 mt-0.5" />
            <View className="flex-1">
              <Text className="text-yellow-800 dark:text-yellow-200 font-semibold mb-2">
                Aviso de Privacidade
              </Text>
              <Text className="text-yellow-700 dark:text-yellow-300 text-sm leading-5">
                Este aplicativo utiliza apenas informações públicas disponíveis na internet. 
                Não coletamos dados pessoais dos usuários e respeitamos todas as leis de privacidade.
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View className="px-6 py-8 mt-4">
          <Text className="text-center text-gray-500 dark:text-gray-400 text-sm">
            Desenvolvido com ♥️ usando React Native e Expo
          </Text>
          <Text className="text-center text-gray-400 dark:text-gray-500 text-xs mt-2">
            © 2024 Óculos OSINT. Todos os direitos reservados.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
