import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

type SongProvider = "apple_itunes" | "melon";

type Song = {
  provider: SongProvider;
  providerSongId: string;
  title: string;
  artist: string;
  album?: string;
  artworkUrl?: string;
};

type SavedSong = Song & {
  savedAt: string;
  singCount: number;
  lastPickedAt?: string;
};

type SongSort = "recent" | "oldest" | "title" | "artist" | "mostPicked";

interface MusicSearchProvider {
  search(query: string): Promise<Song[]>;
}

interface SongRepository {
  list(): Promise<SavedSong[]>;
  save(song: Song): Promise<SavedSong>;
  remove(provider: Song["provider"], providerSongId: string): Promise<void>;
  markPicked(provider: Song["provider"], providerSongId: string): Promise<void>;
}

const STORAGE_KEY = "chagok:saved-songs:v1";
const PLACEHOLDER_NOTE = "♫";

function createSongKey(provider: Song["provider"], providerSongId: string) {
  return `${provider}:${providerSongId}`;
}

class LocalStorageSongRepository implements SongRepository {
  async list() {
    if (typeof window === "undefined") {
      return [];
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as SavedSong[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async save(song: Song) {
    const current = await this.list();
    const nextSong: SavedSong = {
      ...song,
      savedAt: new Date().toISOString(),
      singCount: 0,
    };

    const exists = current.some((item) => createSongKey(item.provider, item.providerSongId) === createSongKey(song.provider, song.providerSongId));
    if (!exists) {
      const next = [nextSong, ...current];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return nextSong;
    }

    return current.find((item) => createSongKey(item.provider, item.providerSongId) === createSongKey(song.provider, song.providerSongId)) as SavedSong;
  }

  async remove(provider: Song["provider"], providerSongId: string) {
    const current = await this.list();
    const next = current.filter((item) => createSongKey(item.provider, item.providerSongId) !== createSongKey(provider, providerSongId));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async markPicked(provider: Song["provider"], providerSongId: string) {
    const current = await this.list();
    const next = current.map((item) => {
      if (createSongKey(item.provider, item.providerSongId) !== createSongKey(provider, providerSongId)) {
        return item;
      }

      return {
        ...item,
        singCount: item.singCount + 1,
        lastPickedAt: new Date().toISOString(),
      };
    });

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
}

// Music search provider - uses proxy API in production, falls back to mock in development
const musicSearchProvider: MusicSearchProvider = {
  async search(query: string) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return [];
    }

    // Try real API first
    try {
      const apiUrl = new URL("/api/search", window.location.origin);
      apiUrl.searchParams.append("q", query);
      
      const response = await fetch(apiUrl.toString());
      if (response.ok) {
        const data = await response.json();
        return data.items || [];
      }
    } catch (error) {
      console.warn("API search failed, using fallback:", error);
      // Fall through to mock provider
    }

    // Fallback to mock data for development
    const sampleSongs: Song[] = [
      {
        provider: "apple_itunes",
        providerSongId: "1001",
        title: "야생화",
        artist: "박효신",
        album: "야생화 - Single",
        artworkUrl: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&q=80",
      },
      {
        provider: "apple_itunes",
        providerSongId: "1002",
        title: "내게 들려주고 싶은 말",
        artist: "태연",
        album: "내게 들려주고 싶은 말",
        artworkUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=400&q=80",
      },
      {
        provider: "melon",
        providerSongId: "1003",
        title: "사랑은 늘 도망가",
        artist: "임영웅",
        album: "사랑은 늘 도망가",
        artworkUrl: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=400&q=80",
      },
      {
        provider: "apple_itunes",
        providerSongId: "1004",
        title: "봄날의 기억",
        artist: "잔나비",
        album: "초록빛",
        artworkUrl: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=400&q=80",
      },
      {
        provider: "melon",
        providerSongId: "1005",
        title: "밤편지",
        artist: "아이유",
        album: "밤편지",
        artworkUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=400&q=80",
      },
    ];

    return sampleSongs.filter((song) => [song.title, song.artist, song.album ?? ""].join(" ").toLowerCase().includes(normalized));
  },
};

function App() {
  const repository = useMemo(() => new LocalStorageSongRepository(), []);
  const [route, setRoute] = useState("/");
  const [savedSongs, setSavedSongs] = useState<SavedSong[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [archiveQuery, setArchiveQuery] = useState("");
  const [sort, setSort] = useState<SongSort>("recent");
  const [selectedPick, setSelectedPick] = useState<SavedSong | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(window.location.pathname || "/");
    };

    syncRoute();
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  useEffect(() => {
    void repository.list().then(setSavedSongs);
  }, [repository]);

  const navigate = useCallback((nextRoute: string) => {
    const normalized = nextRoute.startsWith("/") ? nextRoute : `/${nextRoute}`;
    window.history.pushState({}, "", normalized);
    setRoute(normalized);
  }, []);

  const filteredArchiveSongs = useMemo(() => {
    const query = archiveQuery.trim().toLowerCase();
    const items = savedSongs.filter((song) => {
      if (!query) {
        return true;
      }
      return [song.title, song.artist, song.album ?? ""].join(" ").toLowerCase().includes(query);
    });

    return [...items].sort((left, right) => {
      switch (sort) {
        case "oldest":
          return left.savedAt.localeCompare(right.savedAt);
        case "title":
          return left.title.localeCompare(right.title);
        case "artist":
          return left.artist.localeCompare(right.artist);
        case "mostPicked":
          return right.singCount - left.singCount;
        case "recent":
        default:
          return right.savedAt.localeCompare(left.savedAt);
      }
    });
  }, [archiveQuery, savedSongs, sort]);

  const latestSong = useMemo(() => savedSongs[0] ?? null, [savedSongs]);

  const isSavedSong = useCallback(
    (song: Song) => savedSongs.some((item) => createSongKey(item.provider, item.providerSongId) === createSongKey(song.provider, song.providerSongId)),
    [savedSongs],
  );

  const handleSearch = useCallback(async () => {
    const normalized = searchQuery.trim();
    if (!normalized) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      const results = await musicSearchProvider.search(normalized);
      setSearchResults(results);
    } catch {
      setSearchError("검색 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery]);

  const handleSaveSong = useCallback(async (song: Song) => {
    const nextSong = await repository.save(song);
    setSavedSongs((prev) => {
      const alreadyExists = prev.some((item) => createSongKey(item.provider, item.providerSongId) === createSongKey(song.provider, song.providerSongId));
      if (alreadyExists) {
        return prev;
      }
      return [nextSong, ...prev];
    });
  }, [repository]);

  const handleRemoveSong = useCallback(async (song: SavedSong) => {
    await repository.remove(song.provider, song.providerSongId);
    setSavedSongs((prev) => prev.filter((item) => createSongKey(item.provider, item.providerSongId) !== createSongKey(song.provider, song.providerSongId)));
    if (selectedPick && createSongKey(selectedPick.provider, selectedPick.providerSongId) === createSongKey(song.provider, song.providerSongId)) {
      setSelectedPick(null);
    }
  }, [repository, selectedPick]);

  const handleRandomPick = useCallback(() => {
    if (savedSongs.length === 0) {
      return;
    }

    const nextPick = savedSongs[Math.floor(Math.random() * savedSongs.length)];
    setSelectedPick(nextPick);
  }, [savedSongs]);

  const handleRememberPick = useCallback(async () => {
    if (!selectedPick) {
      return;
    }

    await repository.markPicked(selectedPick.provider, selectedPick.providerSongId);
    setSavedSongs((prev) => prev.map((item) => {
      if (createSongKey(item.provider, item.providerSongId) !== createSongKey(selectedPick.provider, selectedPick.providerSongId)) {
        return item;
      }

      return {
        ...item,
        singCount: item.singCount + 1,
        lastPickedAt: new Date().toISOString(),
      };
    }));
    setSelectedPick(null);
  }, [repository, selectedPick]);

  const renderSongCover = (song: Pick<Song, "artworkUrl" | "title" | "artist">) => {
    if (song.artworkUrl) {
      return (
        <img
          className="song-card__cover"
          src={song.artworkUrl}
          alt={`${song.title} 앨범 커버`}
          onError={(event) => {
            const target = event.currentTarget;
            target.style.display = "none";
            const parent = target.parentElement;
            if (parent) {
              parent.classList.add("song-card__cover--placeholder");
            }
          }}
        />
      );
    }

    return <div className="song-card__cover song-card__cover--placeholder">{PLACEHOLDER_NOTE}</div>;
  };

  const renderScreen = () => {
    if (route === "/songs/new") {
      return (
        <div className="screen">
          <div className="screen__topbar">
            <button className="icon-button" onClick={() => navigate("/")} type="button" aria-label="홈으로 돌아가기">
              ←
            </button>
            <div>
              <p className="eyebrow">NEW SONG</p>
              <h2 className="screen__title">새로운 곡 차곡하기</h2>
            </div>
          </div>

          <div className="search-panel">
            <div className="search-row">
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="곡명·가수를 검색해 주세요"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void handleSearch();
                  }
                }}
              />
              <button className="primary-button" onClick={() => void handleSearch()} type="button">
                검색
              </button>
            </div>
            <p className="helper-text">예: 박효신, 야생화, 밤편지</p>
          </div>

          {searchError ? <div className="state-card">{searchError}</div> : null}
          {isSearching ? <div className="state-card">검색 중…</div> : null}

          {!isSearching && !searchError && searchResults.length === 0 && searchQuery.trim() ? (
            <div className="state-card">검색 결과가 없어요. 다른 검색어로 다시 시도해 주세요.</div>
          ) : null}

          <div className="song-list">
            {searchResults.map((song) => {
              const saved = isSavedSong(song);
              return (
                <div className="song-row" key={`${song.provider}-${song.providerSongId}`}>
                  {renderSongCover(song)}
                  <div className="song-row__body">
                    <p className="song-row__title">{song.title}</p>
                    <p className="song-row__meta">{song.artist} · {song.album}</p>
                  </div>
                  <button
                    className={saved ? "ghost-button ghost-button--active" : "ghost-button"}
                    onClick={() => void handleSaveSong(song)}
                    type="button"
                  >
                    {saved ? "담김" : "+ 차곡"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (route === "/archive") {
      return (
        <div className="screen">
          <div className="screen__topbar">
            <button className="icon-button" onClick={() => navigate("/")} type="button" aria-label="홈으로 돌아가기">
              ←
            </button>
            <div>
              <p className="eyebrow">ARCHIVE</p>
              <h2 className="screen__title">내 차곡</h2>
            </div>
          </div>

          <div className="archive-head">
            <div>
              <p className="screen__subtitle">{savedSongs.length}곡이 차곡차곡 쌓였어요.</p>
              <p className="helper-text">최근 담은 순으로 정리해 두었어요.</p>
            </div>
          </div>

          <div className="search-panel">
            <div className="search-row">
              <input
                value={archiveQuery}
                onChange={(event) => setArchiveQuery(event.target.value)}
                placeholder="내 차곡에서 찾기"
              />
              <select value={sort} onChange={(event) => setSort(event.target.value as SongSort)}>
                <option value="recent">최근 담은 순</option>
                <option value="oldest">오래 담은 순</option>
                <option value="title">제목순</option>
                <option value="artist">가수순</option>
                <option value="mostPicked">자주 꺼낸 순</option>
              </select>
            </div>
          </div>

          <div className="song-grid">
            {filteredArchiveSongs.map((song) => (
              <div className="song-card" key={`${song.provider}-${song.providerSongId}`}>
                {renderSongCover(song)}
                <div className="song-card__body">
                  <p className="song-card__title">{song.title}</p>
                  <p className="song-card__meta">{song.artist}</p>
                </div>
                <button className="text-button" onClick={() => void handleRemoveSong(song)} type="button">
                  삭제
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="screen">
        <div className="topbar">
          <div className="brand-mark">
            <span className="brand-mark__icon">♫</span>
            <div>
              <p className="brand-mark__name">차곡</p>
              <p className="brand-mark__subtitle">내 노래를 차곡차곡</p>
            </div>
          </div>
          <div className="topbar__actions">
            <button className="icon-button" onClick={() => navigate("/archive")} type="button" aria-label="내 차곡 보기">
              ☰
            </button>
            <button className="icon-button icon-button--primary" onClick={() => navigate("/songs/new")} type="button" aria-label="새 곡 추가">
              +
            </button>
          </div>
        </div>

        <div className="hero-card">
          <p className="eyebrow">MY SONG ARCHIVE</p>
          <h1 className="hero-title">기억하고 싶은 노래를 한 장씩 차곡.</h1>
          <p className="hero-copy">좋아하는 노래와 다시 부르고 싶은 노래를 한곳에 모아두고, 필요할 때 바로 꺼내 보세요.</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <p className="stat-card__label">내 차곡</p>
            <p className="stat-card__value">{savedSongs.length}곡</p>
          </div>
          <div className="stat-card">
            <p className="stat-card__label">최근 차곡</p>
            <p className="stat-card__value">{latestSong ? latestSong.artist : "없음"}</p>
          </div>
        </div>

        <div className="action-card">
          <div className="action-card__content">
            <div>
              <p className="eyebrow">TODAY&apos;S PICK</p>
              <h2 className="action-card__title">오늘 뭐 부르지?</h2>
              <p className="action-card__copy">한 곡 꺼내서 바로 기억해 둘 수 있어요.</p>
            </div>
            <div className="dice-badge">🎲</div>
          </div>
          <button className="action-card__button" onClick={() => savedSongs.length > 0 && handleRandomPick()} type="button" disabled={savedSongs.length === 0}>
            한 곡 꺼내기
          </button>
        </div>

        <div className="section-head">
          <div>
            <p className="eyebrow">MY ARCHIVE</p>
            <h2 className="section-title">내 차곡</h2>
          </div>
          <button className="text-button" onClick={() => navigate("/archive")} type="button">
            전체 보기
          </button>
        </div>

        <div className="search-panel search-panel--compact">
          <div className="search-row">
            <input
              value={archiveQuery}
              onChange={(event) => setArchiveQuery(event.target.value)}
              placeholder="내 차곡에서 찾기"
            />
            <select value={sort} onChange={(event) => setSort(event.target.value as SongSort)}>
              <option value="recent">최근 담은 순</option>
              <option value="oldest">오래 담은 순</option>
              <option value="title">제목순</option>
              <option value="artist">가수순</option>
              <option value="mostPicked">자주 꺼낸 순</option>
            </select>
          </div>
        </div>

        <div className="song-grid">
          {filteredArchiveSongs.length === 0 ? (
            <div className="state-card">저장된 곡이 아직 없어요. 먼저 새 곡을 차곡해 주세요.</div>
          ) : (
            filteredArchiveSongs.slice(0, 6).map((song) => (
              <div className="song-card" key={`${song.provider}-${song.providerSongId}`}>
                {renderSongCover(song)}
                <div className="song-card__body">
                  <p className="song-card__title">{song.title}</p>
                  <p className="song-card__meta">{song.artist}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {selectedPick ? (
          <div className="sheet-backdrop" onClick={() => setSelectedPick(null)}>
            <div className="sheet" onClick={(event) => event.stopPropagation()}>
              <div className="sheet__handle" />
              <p className="eyebrow">TODAY&apos;S PICK</p>
              <div className="sheet__cover-wrap">
                {renderSongCover(selectedPick)}
              </div>
              <h3 className="sheet__title">{selectedPick.title}</h3>
              <p className="sheet__meta">{selectedPick.artist} · {selectedPick.album}</p>
              <div className="sheet__actions">
                <button className="secondary-button" onClick={() => { setSelectedPick(null); handleRandomPick(); }} type="button">
                  다시 꺼내기
                </button>
                <button className="primary-button" onClick={() => void handleRememberPick()} type="button">
                  이 곡 기억해둘게
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  return <div className="app-shell">{renderScreen()}</div>;
}

export default App;
