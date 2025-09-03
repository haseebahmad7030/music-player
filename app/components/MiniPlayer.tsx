import React from "react";
import { View, Text, TouchableOpacity, Image, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Play, Pause, SkipForward } from "lucide-react-native";
import * as Haptics from "expo-haptics";

interface MiniPlayerProps {
  isPlaying: boolean;
  currentSong?: {
    id: string;
    filename: string;
    uri: string;
    duration?: number;
  };
  onPlayPause: () => void;
  onNext: () => void;
}

const MiniPlayer = ({
  isPlaying,
  currentSong,
  onPlayPause,
  onNext,
}: MiniPlayerProps) => {
  const router = useRouter();

  if (!currentSong) return null;

  const albumArtUri = (() => {
    // @ts-ignore albumId may exist depending on platform
    const albumId = (currentSong as any).albumId as string | undefined;
    if (Platform.OS === "android" && albumId) {
      return `content://media/external/audio/albumart/${albumId}`;
    }
    return undefined;
  })();

  const handlePlayPause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPlayPause();
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onNext();
  };

  const navigateToNowPlaying = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/now-playing");
  };

  return (
    <TouchableOpacity
      onPress={navigateToNowPlaying}
      className="absolute bottom-0 w-full bg-gray-900 border-t border-gray-800 h-[70px] flex-row items-center justify-between px-4"
    >
      {/* Song Info */}
      <View className="flex-row items-center flex-1">
        <Image
          source={{
            uri:
              albumArtUri || "https://cdn-icons-png.flaticon.com/512/727/727245.png",
          }}
          className="w-12 h-12 rounded-md mr-3"
        />
        <View className="flex-1 pr-2">
          <Text
            className="text-white font-medium text-base truncate"
            numberOfLines={1}
          >
            {currentSong.filename || "Unknown Title"}
          </Text>
          <Text
            className="text-gray-400 text-sm truncate"
            numberOfLines={1}
          >
            Local Music
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View className="flex-row items-center">
        <TouchableOpacity
          onPress={handlePlayPause}
          className="w-10 h-10 rounded-full bg-gray-800 items-center justify-center mr-2"
        >
          {isPlaying ? (
            <Pause size={20} color="#fff" />
          ) : (
            <Play size={20} color="#fff" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNext}
          className="w-10 h-10 rounded-full bg-gray-800 items-center justify-center"
        >
          <SkipForward size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export default MiniPlayer;
