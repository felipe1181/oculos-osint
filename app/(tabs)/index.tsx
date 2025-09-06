import peopleData from '@/data/people.json';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FlatList, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Person {
  id: string;
  name: string;
  imageUrl: string;
}

export default function HomeScreen() {
  const [people, setPeople] = useState<Person[]>([]);

  useEffect(() => {
    setPeople(peopleData);
  }, []);

  const handlePersonPress = (person: Person) => {
    router.push({
      pathname: '/loading',
      params: {
        personId: person.id,
        personName: person.name,
        imageUrl: person.imageUrl,
      },
    });
  };

  const renderPersonItem = ({ item }: { item: Person }) => (
    <TouchableOpacity
      className="bg-white dark:bg-gray-800 rounded-xl m-2 p-4 shadow-lg flex-row items-center space-x-4 border border-gray-100 dark:border-gray-700"
      onPress={() => handlePersonPress(item)}
      activeOpacity={0.7}
    >
      <View className="relative">
        <Image
          source={{ uri: item.imageUrl }}
          className="w-16 h-16 rounded-full"
          contentFit="cover"
        />
        <View className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-gray-800" />
      </View>
      
      <View className="flex-1">
        <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
          {item.name}
        </Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          Toque para buscar informações
        </Text>
      </View>
      
      <View className="p-2">
        <Text className="text-2xl text-blue-500">→</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <StatusBar barStyle="auto" />
      
      {/* Header */}
      <View className="px-6 py-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <View className="flex-row items-center justify-center mb-2">
          <Image
            source={require('@/assets/images/icon.png')}
            className="w-12 h-12 mr-3"
            contentFit="contain"
          />
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">
            Óculos
          </Text>
        </View>
        <Text className="text-center text-gray-600 dark:text-gray-300 text-sm">
          Análise OSINT através de Engenharia Reversa de Imagens
        </Text>
      </View>

      {/* People List */}
      <FlatList
        data={people}
        renderItem={renderPersonItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 8 }}
        showsVerticalScrollIndicator={false}
        numColumns={1}
        ItemSeparatorComponent={() => <View className="h-2" />}
        ListEmptyComponent={() => (
          <View className="flex-1 justify-center items-center py-20">
            <Text className="text-gray-500 dark:text-gray-400 text-lg">
              Nenhuma pessoa encontrada
            </Text>
          </View>
        )}
      />

      {/* Footer Info */}
      <View className="px-6 py-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <Text className="text-center text-xs text-gray-500 dark:text-gray-400">
          Selecione uma pessoa para iniciar a busca de informações públicas
        </Text>
      </View>
    </SafeAreaView>
  );
}
