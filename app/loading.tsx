import { useOsintApiService } from '@/services/osintApiService';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoadingScreen() {
  const { personId, personName, imageUrl } = useLocalSearchParams<{
    personId: string;
    personName: string;
    imageUrl: string;
  }>();

  const [currentStep, setCurrentStep] = useState(0);
  const [progress] = useState(new Animated.Value(0));
  const [rotateValue] = useState(new Animated.Value(0));
  const osintApiService = useOsintApiService();

  const steps = [
    'Conectando ao servidor...',
    'Enviando imagem para análise...',
    'Executando busca reversa...',
    'Processando dados com IA...',
    'Buscando informações na internet...',
    'Organizando resultados...',
  ];

  useEffect(() => {
    // Animação de rotação contínua
    const rotateAnimation = () => {
      rotateValue.setValue(0);
      Animated.timing(rotateValue, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(() => rotateAnimation());
    };
    rotateAnimation();

    // Simulação do progresso
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 800);

    // Animação da barra de progresso
    Animated.timing(progress, {
      toValue: 1,
      duration: 5000,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

    // Executar busca OSINT
    const performSearch = async () => {
      try {
        const result = await osintApiService.searchPersonByImage(imageUrl || '');
        
        // Navegar para tela de detalhes
        setTimeout(() => {
          router.replace({
            pathname: '/person-details',
            params: {
              personId,
              personName,
              imageUrl,
              searchResult: JSON.stringify(result),
            },
          });
        }, 1000);
      } catch (error) {
        console.error('Erro na busca OSINT:', error);
        
        let errorMessage = 'Erro desconhecido';
        if (error instanceof Error) {
          errorMessage = error.message;
        }
        
        // Mostrar alerta com erro específico
        Alert.alert(
          '❌ Erro na Busca OSINT',
          errorMessage,
          [
            {
              text: 'Configurações',
              onPress: () => router.replace('/(tabs)/configuracoes'),
            },
            {
              text: 'Voltar',
              onPress: () => router.back(),
              style: 'cancel',
            },
          ]
        );
      }
    };

    performSearch();

    return () => {
      clearInterval(stepInterval);
    };
  }, []);

  const rotateInterpolate = rotateValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView className="flex-1 bg-gradient-to-br from-blue-900 to-purple-900">
      <View className="flex-1 justify-center items-center px-8">
        
        {/* Logo animado */}
        <View className="items-center mb-12">
          <Animated.View
            style={{
              transform: [{ rotate: rotateInterpolate }],
            }}
            className="relative"
          >
            <Image
              source={require('@/assets/images/icon.png')}
              className="w-24 h-24"
              contentFit="contain"
            />
          </Animated.View>
          <Text className="text-white text-2xl font-bold mt-4">Óculos</Text>
          <Text className="text-blue-200 text-sm">OSINT Intelligence</Text>
        </View>

        {/* Imagem da pessoa sendo analisada */}
        <View className="mb-8">
          <View className="relative">
            <Image
              source={{ uri: imageUrl }}
              className="w-32 h-32 rounded-full border-4 border-white"
              contentFit="cover"
            />
            <View className="absolute -bottom-2 -right-2">
              <View className="bg-blue-500 rounded-full p-2">
                <ActivityIndicator size="small" color="white" />
              </View>
            </View>
          </View>
          <Text className="text-white text-lg font-semibold mt-4 text-center">
            {personName}
          </Text>
        </View>

        {/* Status atual */}
        <View className="w-full mb-8">
          <Text className="text-blue-200 text-center text-lg mb-4">
            {steps[currentStep]}
          </Text>
          
          {/* Barra de progresso */}
          <View className="w-full h-2 bg-blue-800 rounded-full overflow-hidden">
            <Animated.View
              style={{ width: progressWidth }}
              className="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full"
            />
          </View>
          
          <Text className="text-blue-300 text-center text-sm mt-2">
            Etapa {currentStep + 1} de {steps.length}
          </Text>
        </View>

        {/* Informações sobre OSINT */}
        <View className="bg-black/20 rounded-xl p-6 w-full">
          <Text className="text-white text-lg font-semibold mb-2 text-center">
            🔍 Análise OSINT em Andamento
          </Text>
          <Text className="text-blue-200 text-sm text-center leading-5">
            Realizando engenharia reversa da imagem para buscar informações públicas 
            disponíveis na internet através de técnicas avançadas de OSINT 
            (Open Source Intelligence).
          </Text>
        </View>

        {/* Indicadores de atividade */}
        <View className="flex-row justify-center mt-8 space-x-2">
          {[0, 1, 2].map((index) => (
            <View
              key={index}
              className={`w-3 h-3 rounded-full ${
                index <= currentStep % 3 ? 'bg-blue-400' : 'bg-blue-800'
              }`}
            />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
