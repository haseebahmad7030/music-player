import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TouchableOpacity, Platform, Image } from "react-native";
import { StatusBar } from "expo-status-bar";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import Slider from "@react-native-community/slider"; // better slider package
import {
  ChevronDown,
  Heart,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Volume2,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import { usePlayback } from "./PlaybackContext";

export default function NowPlaying() {
  const { currentSong: song, sound, isPlaying, togglePlayback, playNext, playPrev, seekSeconds, setVolume, shuffleEnabled, repeatEnabled, toggleShuffle, toggleRepeat, toggleFavorite, isFavorite } = usePlayback();
  const router = useRouter();
  const [favorite, setFavorite] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(song?.duration || 0);
  const [volume, setVolumeState] = useState(1);

  // Track progress by polling to avoid overriding the global status handler
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (sound) {
      interval = setInterval(async () => {
        try {
          const status: any = await sound.getStatusAsync();
          if (status?.isLoaded) {
            setProgress(status.positionMillis / 1000);
            setDuration((status.durationMillis || 0) / 1000);
            if (typeof status.volume === "number") {
              setVolumeState(status.volume);
            }
          }
        } catch {}
      }, 500);
    }
    return () => {
      if (interval !== undefined) clearInterval(interval);
    };
  }, [sound]);

  const artworkUri = useMemo(() => {
    if (!song) return undefined;
    // Try Android album art content provider if available
    // content://media/external/audio/albumart/{albumId}
    // Fallback to placeholder icon
    // MediaLibrary assets generally don't expose embedded artwork directly in Expo
    // so this best-effort approach primarily helps on Android devices
    // iOS will use the fallback
    // @ts-ignore albumId may exist on MediaLibrary.Asset
    const albumId = (song as any).albumId as string | undefined;
    if (Platform.OS === "android" && albumId) {
      return `content://media/external/audio/albumart/${albumId}`;
    }
    return undefined;
  }, [song]);

  // Format time MM:SS
  const formatTime = (seconds: number) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const handleSeek = async (value: number) => {
    await seekSeconds(value);
    setProgress(value);
  };

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />

      {/* Background with blur */}
      <View className="absolute w-full h-full">
        <Image
          source={require("../assets/images/musical-icon.png")}
          style={{ width: "100%", height: "100%", opacity: 0.3 }}
          resizeMode="contain"
        />
        <BlurView intensity={80} className="absolute w-full h-full" />
      </View>

      {/* Header */}
      <View className="flex-row justify-between items-center p-4 pt-12">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <ChevronDown size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-semibold">Now Playing</Text>
        <TouchableOpacity
          onPress={() => song?.id && toggleFavorite(song.id)}
          className="p-2"
        >
          <Heart
            size={24}
            color={song?.id && isFavorite(song.id) ? "#ff3b30" : "white"}
            fill={song?.id && isFavorite(song.id) ? "#ff3b30" : "none"}
          />
        </TouchableOpacity>
      </View>

      {/* Album Artwork (placeholder since MediaLibrary songs don’t have artwork) */}
      <View className="items-center justify-center px-8 py-10">
        <Image
          source={{
            uri:
              artworkUri || "https://cdn-icons-png.flaticon.com/512/727/727245.png",
          }}
          style={{ width: 288, height: 288, borderRadius: 12 }}
          resizeMode="cover"
        />
      </View>

      {/* Song Info */}
      <View className="px-8">
        <Text className="text-white text-2xl font-bold">
          {song?.filename || "Unknown Title"}
        </Text>
        <Text className="text-gray-400 text-lg">Local Music</Text>
      </View>

      {/* Progress Bar */}
      <View className="px-8 mt-8">
        <Slider
          value={progress}
          minimumValue={0}
          maximumValue={duration}
          minimumTrackTintColor="#ffffff"
          maximumTrackTintColor="#555555"
          thumbTintColor="#ffffff"
          onSlidingComplete={handleSeek}
        />
        <View className="flex-row justify-between">
          <Text className="text-gray-400">{formatTime(progress)}</Text>
          <Text className="text-gray-400">{formatTime(duration)}</Text>
        </View>
      </View>

      {/* Controls */}
      <View className="flex-row justify-between items-center px-8 mt-8">
        <TouchableOpacity
          onPress={toggleShuffle}
          className="p-3"
        >
          <Shuffle size={24} color={shuffleEnabled ? "#1DB954" : "white"} />
        </TouchableOpacity>

        <View className="flex-row items-center">
          <TouchableOpacity onPress={playPrev} className="p-3">
            <SkipBack size={32} color="white" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlayback}
            className="bg-white rounded-full p-4 mx-5"
          >
            {isPlaying ? (
              <Pause size={32} color="black" />
            ) : (
              <Play size={32} color="black" />
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={playNext} className="p-3">
            <SkipForward size={32} color="white" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={toggleRepeat} className="p-3">
          <Repeat size={24} color={repeatEnabled ? "#1DB954" : "white"} />
        </TouchableOpacity>
      </View>

      {/* Volume Control */}
      <View className="flex-row items-center px-12 mt-8">
        <Volume2 size={20} color="white" />
        <Slider
          value={volume}
          minimumValue={0}
          maximumValue={1}
          minimumTrackTintColor="#ffffff"
          maximumTrackTintColor="#555555"
          thumbTintColor="#ffffff"
          style={{ flex: 1, marginLeft: 10 }}
          onValueChange={(value: number) => setVolumeState(value)}
          onSlidingComplete={async (value: number) => {
            await setVolume(value);
          }}
        />
      </View>
    </View>
  );
}
