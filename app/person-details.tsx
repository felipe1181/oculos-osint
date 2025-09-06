import type { PersonInfo } from '@/services/osintService';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, ScrollView, Share, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PersonDetailsScreen() {
  const { personId, personName, imageUrl, searchResult } = useLocalSearchParams<{
    personId: string;
    personName: string;
    imageUrl: string;
    searchResult: string;
  }>();

  const [showFullSummary, setShowFullSummary] = useState(false);
  
  // Parse dos resultados da busca
  let personInfo: PersonInfo | null = null;
  try {
    personInfo = JSON.parse(searchResult || '{}');
  } catch (error) {
    console.error('Erro ao parsear resultados:', error);
  }

  const handleShareResults = async () => {
    if (!personInfo) return;
    
    try {
      await Share.share({
        message: `Informações encontradas sobre ${personInfo.nome}:\n\n${personInfo.resumo_final}`,
        title: `Análise OSINT - ${personInfo.nome}`,
      });
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
    }
  };

  const handleOpenUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error('Erro ao abrir URL:', error);
    }
  };

  if (!personInfo) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
        <View className="flex-1 justify-center items-center px-8">
          <Text className="text-red-500 text-lg text-center">
            Erro ao carregar informações da pessoa
          </Text>
          <TouchableOpacity
            className="mt-4 bg-blue-500 px-6 py-3 rounded-lg"
            onPress={() => router.back()}
          >
            <Text className="text-white font-semibold">Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const truncatedSummary = personInfo.resumo_final.length > 200 
    ? personInfo.resumo_final.substring(0, 200) + '...'
    : personInfo.resumo_final;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <View className="bg-white dark:bg-gray-800 px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-row items-center"
        >
          <Ionicons name="arrow-back" size={24} color="#3B82F6" />
          <Text className="text-blue-500 ml-2 text-lg">Voltar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={handleShareResults}
          className="p-2"
        >
          <Ionicons name="share-outline" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View className="bg-white dark:bg-gray-800 px-6 py-8 items-center">
          <View className="relative mb-4">
            <Image
              source={{ uri: imageUrl }}
              className="w-32 h-32 rounded-full border-4 border-blue-500"
              contentFit="cover"
            />
            <View className="absolute -bottom-2 -right-2 bg-green-500 w-8 h-8 rounded-full border-4 border-white dark:border-gray-800 flex items-center justify-center">
              <Ionicons name="checkmark" size={16} color="white" />
            </View>
          </View>
          
          <Text className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-2">
            {personInfo.nome}
          </Text>
          
          <View className="bg-blue-100 dark:bg-blue-900 px-4 py-2 rounded-full">
            <Text className="text-blue-800 dark:text-blue-200 text-sm font-medium">
              ✓ Identificado via OSINT
            </Text>
          </View>
        </View>

        {/* Divider */}
        <View className="h-2 bg-gray-100 dark:bg-gray-800" />

        {/* Summary Section */}
        <View className="bg-white dark:bg-gray-800 px-6 py-6">
          <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            📊 Informações Encontradas na Internet
          </Text>
          
          <View className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl">
            <Text className="text-gray-800 dark:text-gray-200 leading-6 text-base">
              {showFullSummary ? personInfo.resumo_final : truncatedSummary}
            </Text>
            
            {personInfo.resumo_final.length > 200 && (
              <TouchableOpacity
                onPress={() => setShowFullSummary(!showFullSummary)}
                className="mt-3"
              >
                <Text className="text-blue-600 dark:text-blue-400 font-medium">
                  {showFullSummary ? 'Ver menos' : 'Ver mais'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* URLs Section */}
        <View className="bg-white dark:bg-gray-800 px-6 py-6 mt-2">
          <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            🔗 Fontes Encontradas ({personInfo.urls.length})
          </Text>
          
          {personInfo.urls.map((url, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => handleOpenUrl(url)}
              className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-3 flex-row items-center"
            >
              <View className="flex-1">
                <Text className="text-blue-600 dark:text-blue-400 font-medium mb-1">
                  {url.replace('https://', '').replace('http://', '').split('/')[0]}
                </Text>
                <Text className="text-gray-600 dark:text-gray-300 text-sm" numberOfLines={2}>
                  {url}
                </Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Detailed Information */}
        {personInfo.entendimento_por_url && Object.keys(personInfo.entendimento_por_url).length > 0 && (
          <View className="bg-white dark:bg-gray-800 px-6 py-6 mt-2">
            <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              🔍 Análise Detalhada por Fonte
            </Text>
            
            {Object.entries(personInfo.entendimento_por_url).map(([url, info], index) => (
              <View key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-4">
                <TouchableOpacity
                  onPress={() => handleOpenUrl(url)}
                  className="flex-row items-center mb-2"
                >
                  <Text className="text-blue-600 dark:text-blue-400 font-medium flex-1" numberOfLines={1}>
                    {url.replace('https://', '').replace('http://', '').split('/')[0]}
                  </Text>
                  <Ionicons name="open-outline" size={16} color="#6B7280" />
                </TouchableOpacity>
                
                <Text className="text-gray-700 dark:text-gray-300 leading-5">
                  {info !== "Nenhuma informação relevante encontrada." ? info : "Nenhuma informação relevante encontrada nesta fonte."}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View className="bg-gray-100 dark:bg-gray-800 px-6 py-8 mt-4">
          <View className="items-center">
            <Image
              source={require('@/assets/images/icon.png')}
              className="w-8 h-8 mb-2"
              contentFit="contain"
            />
            <Text className="text-gray-500 dark:text-gray-400 text-sm text-center">
              Análise realizada através de técnicas OSINT
            </Text>
            <Text className="text-gray-400 dark:text-gray-500 text-xs text-center mt-1">
              Todas as informações são públicas e disponíveis na internet
            </Text>
          </View>
        </View>

        {/* Safe area for bottom */}
        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
