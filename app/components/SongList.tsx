import React from "react";
import { View, Text, FlatList, TouchableOpacity, Image, Platform } from "react-native";
import { Play, MoreVertical } from "lucide-react-native";
import * as MediaLibrary from "expo-media-library";

type Song = MediaLibrary.Asset; // directly use the asset type

type SongListProps = {
  songs: Song[];
  onSongPress: (song: Song) => void;
};

const SongList = ({ songs, onSongPress }: SongListProps) => {
  const renderSongItem = ({ item }: { item: Song }) => (
    <TouchableOpacity
      className="flex-row items-center p-4 border-b border-gray-200 dark:border-gray-800"
      onPress={() => onSongPress(item)}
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
        <Text className="text-base font-medium text-gray-900 dark:text-white">
          {item.filename}
        </Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          {item.duration
            ? `${Math.floor(item.duration / 60)}:${String(
                Math.floor(item.duration % 60)
              ).padStart(2, "0")}`
            : "0:00"}
        </Text>
      </View>
      <View className="flex-row">
        <TouchableOpacity className="p-2" onPress={() => onSongPress(item)}>
          <Play size={20} color="#6366f1" />
        </TouchableOpacity>
        {/* <TouchableOpacity className="p-2">
          <MoreVertical size={20} color="#9ca3af" />
        </TouchableOpacity> */}
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <FlatList
        data={songs}
        keyExtractor={(item) => item.id}
        renderItem={renderSongItem}
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-20" // Extra padding at bottom for mini player
      />
    </View>
  );
};

export default SongList;
