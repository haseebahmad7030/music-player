import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as MediaLibrary from "expo-media-library";
import { Audio } from "expo-av";

type PermissionStatus = MediaLibrary.PermissionStatus | null;

type PlaybackContextValue = {
  permissionStatus: PermissionStatus;
  isLoading: boolean;
  songs: MediaLibrary.Asset[];
  currentIndex: number | null;
  currentSong: MediaLibrary.Asset | null;
  isPlaying: boolean;
  sound: Audio.Sound | null;
  shuffleEnabled: boolean;
  repeatEnabled: boolean;
  favoriteIds: Set<string>;
  requestPermissionsAndLoad: () => Promise<void>;
  playSongByIndex: (index: number) => Promise<void>;
  togglePlayback: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrev: () => Promise<void>;
  seekSeconds: (seconds: number) => Promise<void>;
  setVolume: (value: number) => Promise<void>;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  toggleFavorite: (songId: string) => void;
  isFavorite: (songId: string) => boolean;
};

const PlaybackContext = createContext<PlaybackContextValue | undefined>(undefined);

export const PlaybackProvider = ({ children }: { children: React.ReactNode }) => {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [songs, setSongs] = useState<MediaLibrary.Asset[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(false);
  const [repeatEnabled, setRepeatEnabled] = useState<boolean>(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const soundRef = useRef<Audio.Sound | null>(null);

  const currentSong = useMemo(() => {
    if (currentIndex === null) return null;
    return songs[currentIndex] ?? null;
  }, [currentIndex, songs]);

  const unloadCurrent = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current.setOnPlaybackStatusUpdate(null);
      soundRef.current = null;
    }
  }, []);

  const loadSongs = useCallback(async () => {
    try {
      setIsLoading(true);
      const media = await MediaLibrary.getAssetsAsync({ mediaType: "audio", first: 200 });
      setSongs(media.assets);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const requestPermissionsAndLoad = useCallback(async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setPermissionStatus(status);
    if (status === "granted") {
      await loadSongs();
    } else {
      setIsLoading(false);
    }
  }, [loadSongs]);

  useEffect(() => {
    (async () => {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      await requestPermissionsAndLoad();
    })();
    return () => {
      unloadCurrent();
    };
  }, [requestPermissionsAndLoad, unloadCurrent]);

  const getNextIndex = useCallback((fromIndex: number): number => {
    if (!songs.length) return fromIndex;
    if (shuffleEnabled) {
      if (songs.length === 1) return fromIndex;
      let next = fromIndex;
      while (next === fromIndex) {
        next = Math.floor(Math.random() * songs.length);
      }
      return next;
    }
    // repeatEnabled or not, we wrap around for simplicity
    return (fromIndex + 1) % songs.length;
  }, [songs, shuffleEnabled]);

  const playSongByIndex = useCallback(async (index: number) => {
    if (!songs[index]) return;
    await unloadCurrent();
    const asset = songs[index];
    const { sound } = await Audio.Sound.createAsync({ uri: asset.uri }, { shouldPlay: true });
    // Auto-advance when finished based on this specific index
    sound.setOnPlaybackStatusUpdate((status: any) => {
      if (status?.isLoaded && status?.didJustFinish) {
        const next = getNextIndex(index);
        if (repeatEnabled || shuffleEnabled || songs.length > 1) {
          // fire-and-forget next track using explicit index
          playSongByIndex(next);
        }
      }
    });
    soundRef.current = sound;
    setCurrentIndex(index);
    setIsPlaying(true);
  }, [songs, unloadCurrent, getNextIndex, repeatEnabled, shuffleEnabled]);

  const togglePlayback = useCallback(async () => {
    const sound = soundRef.current;
    if (!sound) return;
    const status = await sound.getStatusAsync();
    if (!status.isLoaded) return;
    if (status.isPlaying) {
      await sound.pauseAsync();
      setIsPlaying(false);
    } else {
      await sound.playAsync();
      setIsPlaying(true);
    }
  }, []);

  const playNext = useCallback(async () => {
    if (!songs.length) return;
    const next = currentIndex === null ? 0 : getNextIndex(currentIndex);
    await playSongByIndex(next);
  }, [currentIndex, songs, playSongByIndex, getNextIndex]);

  const playPrev = useCallback(async () => {
    if (!songs.length) return;
    if (shuffleEnabled) {
      // pick a random other index
      const randomIndex = getNextIndex(currentIndex ?? 0);
      await playSongByIndex(randomIndex);
      return;
    }
    const prev = currentIndex === null ? 0 : (currentIndex - 1 + songs.length) % songs.length;
    await playSongByIndex(prev);
  }, [currentIndex, songs, playSongByIndex, shuffleEnabled, getNextIndex]);

  const seekSeconds = useCallback(async (seconds: number) => {
    const sound = soundRef.current;
    if (!sound) return;
    await sound.setPositionAsync(Math.max(0, seconds * 1000));
  }, []);

  const setVolume = useCallback(async (value: number) => {
    const sound = soundRef.current;
    if (!sound) return;
    await sound.setVolumeAsync(Math.max(0, Math.min(1, value)));
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleEnabled((s) => !s);
  }, []);

  const toggleRepeat = useCallback(() => {
    setRepeatEnabled((r) => !r);
  }, []);

  const toggleFavorite = useCallback((songId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) next.delete(songId);
      else next.add(songId);
      return next;
    });
  }, []);

  const isFavorite = useCallback((songId: string) => favoriteIds.has(songId), [favoriteIds]);

  const value = useMemo<PlaybackContextValue>(() => ({
    permissionStatus,
    isLoading,
    songs,
    currentIndex,
    currentSong,
    isPlaying,
    sound: soundRef.current,
    shuffleEnabled,
    repeatEnabled,
    favoriteIds,
    requestPermissionsAndLoad,
    playSongByIndex,
    togglePlayback,
    playNext,
    playPrev,
    seekSeconds,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    toggleFavorite,
    isFavorite,
  }), [permissionStatus, isLoading, songs, currentIndex, currentSong, isPlaying, shuffleEnabled, repeatEnabled, favoriteIds, requestPermissionsAndLoad, playSongByIndex, togglePlayback, playNext, playPrev, seekSeconds, setVolume, toggleShuffle, toggleRepeat, toggleFavorite, isFavorite]);

  return (
    <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>
  );
};

export const usePlayback = () => {
  const ctx = useContext(PlaybackContext);
  if (!ctx) throw new Error("usePlayback must be used within PlaybackProvider");
  return ctx;
};


