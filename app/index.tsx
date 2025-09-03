import React, { useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as MediaLibrary from "expo-media-library";
import { Music, Settings, Heart } from "lucide-react-native";

import SongList from "./components/SongList";
import MiniPlayer from "./components/MiniPlayer";
import { usePlayback } from "./PlaybackContext";

export default function HomeScreen() {
  const router = useRouter();
  const {
    permissionStatus,
    isLoading,
    songs,
    currentSong,
    isPlaying,
    playSongByIndex,
    togglePlayback,
    playNext,
    favoriteIds,
  } = usePlayback();

  useEffect(() => {
    // no-op hook to keep parity and for future side-effects
  }, []);

  // Render permission error view
  if (permissionStatus === "denied") {
    return (
      <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
        <View className="flex-1 justify-center items-center p-4">
          <Text className="text-xl font-bold text-center mb-4 text-gray-800 dark:text-white">
            Permission Required
          </Text>
          <Text className="text-center mb-6 text-gray-600 dark:text-gray-300">
            This app needs access to your media library to display and play your
            songs.
          </Text>
          <TouchableOpacity
            className="bg-blue-500 py-3 px-6 rounded-full"
            onPress={() => MediaLibrary.requestPermissionsAsync()}
          >
            <Text className="text-white font-medium">Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
      <StatusBar style="auto" />

      {/* Header */}
      <View className="flex-row justify-between items-center p-4 border-b border-gray-200 dark:border-gray-800">
        <View className="flex-row items-center">
          <Music size={24} color="#3b82f6" />
          <Text className="text-xl font-bold ml-2 text-gray-800 dark:text-white">
            Music Player
          </Text>
        </View>
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => router.push("/favorites" as any)} className="mr-4">
            <Heart size={24} color={favoriteIds.size ? "#ef4444" : "#64748b"} />
          </TouchableOpacity>
          {/* <TouchableOpacity>
            <Settings size={24} color="#64748b" />
          </TouchableOpacity> */}
        </View>
      </View>

      {/* Main Content */}
      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text className="mt-4 text-gray-600 dark:text-gray-400">
            Loading your music library...
          </Text>
        </View>
      ) : (
        <SongList
          songs={songs}
          onSongPress={(song) => {
            const index = songs.findIndex((s) => s.id === song.id);
            if (index >= 0) {
              playSongByIndex(index).then(() => router.push("/now-playing"));
            }
          }}
        />
      )}

      {/* Mini Player */}
      {currentSong && (
        <><MiniPlayer
          currentSong={currentSong}
          isPlaying={isPlaying}
          onPlayPause={togglePlayback}
          onNext={playNext} />
          </>
      )}
    </SafeAreaView>
  );
}
