import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, FlatList, Image, Platform } from "react-native";
import { useRouter } from "expo-router";
import { usePlayback } from "./PlaybackContext";
import { ChevronLeft } from "lucide-react-native";

export default function FavoritesScreen() {
  const router = useRouter();
  const { songs, favoriteIds, toggleFavorite, playSongByIndex } = usePlayback();

  const favoriteSongs = useMemo(() => songs.filter((s) => favoriteIds.has(s.id)), [songs, favoriteIds]);

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <View className="flex-row justify-between items-center p-4 border-b border-gray-200 dark:border-gray-800 pt-12">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <ChevronLeft size={24} color="#3b82f6" />
        </TouchableOpacity>
        <Text className="text-gray-900 dark:text-white text-lg font-semibold">Favorites</Text>
        <View style={{ width: 50 }} />
      </View>
      {favoriteSongs.length === 0 ? (
        <View className="flex-1 items-center justify-center p-6">
          <Text className="text-gray-600 dark:text-gray-300 text-center">No favorites yet. Tap the heart on Now Playing to add some.</Text>
        </View>
      ) : (
        <FlatList
          data={favoriteSongs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="flex-row items-center p-4 border-b border-gray-200 dark:border-gray-800"
              onPress={() => {
                const index = songs.findIndex((s) => s.id === item.id);
                if (index >= 0) {
                  playSongByIndex(index).then(() => router.push("/now-playing"));
                }
              }}
            >
              <Image
                source={{
                  uri: (() => {
                    // @ts-ignore albumId may exist depending on platform
                    const albumId = (item as any).albumId as string | undefined;
                    if (Platform.OS === "android" && albumId) {
                      return `content://media/external/audio/albumart/${albumId}`;
                    }
                    return "https://cdn-icons-png.flaticon.com/512/727/727245.png";
                  })(),
                }}
                className="w-12 h-12 rounded-md bg-gray-300"
              />
              <View className="flex-1 ml-3">
                <Text className="text-base font-medium text-gray-900 dark:text-white">{item.filename}</Text>
                <Text className="text-sm text-gray-500 dark:text-gray-400">Local Music</Text>
              </View>
              <TouchableOpacity className="p-2" onPress={() => toggleFavorite(item.id)}>
                <Text className="text-red-500">♥</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-6"
        />
      )}
    </View>
  );
}


