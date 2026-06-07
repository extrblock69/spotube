import React, { useState, useRef, useEffect } from 'react';
import { Search, Play, Pause, AlertCircle, Terminal, Info, Volume2 } from 'lucide-react';
import './index.css';

// Using environment variable with fallback for local dev
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);

  const audioRef = useRef(null);

  const addLog = (message, type = 'info', data = null) => {
    const timestamp = new Date().toISOString().substring(11, 23);
    const newLog = { timestamp, message, type, data };
    setLogs(prev => [...prev, newLog]);

    // Also log to browser console as requested
    if (type === 'error') {
      console.error(`[${timestamp}] ${message}`, data || '');
    } else if (type === 'warn') {
      console.warn(`[${timestamp}] ${message}`, data || '');
    } else {
      console.log(`[${timestamp}] ${message}`, data || '');
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);
    setResults([]);

    addLog(`Searching for: "${query}"`, 'info');

    try {
      const response = await fetch(`${API_BASE_URL}/api/search/songs?query=${encodeURIComponent(query)}`);

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      addLog(`Search API Response Received`, 'success', data);

      if (data.success && data.data && data.data.results) {
        setResults(data.data.results);
        addLog(`Found ${data.data.results.length} results`, 'success');
      } else {
        addLog('No results found or unexpected response structure', 'warn', data);
        setResults([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to search songs');
      addLog(`Search failed: ${err.message}`, 'error', err);
    } finally {
      setIsLoading(false);
    }
  };

  const playSong = (song) => {
    addLog(`Playing song: ${song.name}`, 'info', song);

    // Find highest quality stream URL
    if (!song.downloadUrl || song.downloadUrl.length === 0) {
      addLog('No stream URLs available for this song', 'error');
      setError(`Cannot play "${song.name}": No stream URLs available`);
      return;
    }

    // Sort by quality to get the best one (usually the last or highest kbps)
    const sortedUrls = [...song.downloadUrl].sort((a, b) => {
      const aKbps = parseInt(a.quality.replace('kbps', '')) || 0;
      const bKbps = parseInt(b.quality.replace('kbps', '')) || 0;
      return bKbps - aKbps; // Descending
    });

    const streamUrl = sortedUrls[0].url;
    addLog(`Selected stream URL (${sortedUrls[0].quality}): ${streamUrl}`, 'info');

    setCurrentlyPlaying({
      ...song,
      streamUrl
    });

    setIsPlaying(true);
  };

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        addLog('Paused playback', 'info');
      } else {
        audioRef.current.play().catch(e => {
          addLog('Playback failed', 'error', e);
          setIsPlaying(false);
        });
        addLog('Resumed playback', 'info');
      }
      setIsPlaying(!isPlaying);
    }
  };

  useEffect(() => {
    if (currentlyPlaying && audioRef.current) {
      audioRef.current.src = currentlyPlaying.streamUrl;
      audioRef.current.play().catch(e => {
        addLog(`Playback auto-play error: ${e.message}`, 'error', e);
        setIsPlaying(false);
      });
    }
  }, [currentlyPlaying]);

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const runTestMode = async () => {
    setShowLogs(true);
    addLog('--- DIAGNOSTIC TEST MODE INITIATED ---', 'info');
    addLog('Checking API Backend Connectivity...', 'info');

    try {
      addLog(`Pinging base URL: ${API_BASE_URL}`, 'info');

      const testQuery = "Arijit Singh";
      addLog(`Running sample search for: "${testQuery}"`, 'info');

      const response = await fetch(`${API_BASE_URL}/api/search/songs?query=${encodeURIComponent(testQuery)}`);

      if (response.ok) {
        const data = await response.json();
        addLog('Search successful!', 'success', data);

        if (data.data?.results?.length > 0) {
          const sampleSong = data.data.results[0];
          addLog('Sample song object structure:', 'info', sampleSong);
          addLog(`Stream URLs available: ${sampleSong.downloadUrl?.length || 0}`, 'info', sampleSong.downloadUrl);
        } else {
          addLog('Search returned empty results', 'warn');
        }
      } else {
        addLog(`API returned error status: ${response.status}`, 'error');
      }

    } catch (err) {
      addLog(`Diagnostic failed: ${err.message}`, 'error', err);
    }

    addLog('--- DIAGNOSTIC TEST MODE COMPLETE ---', 'info');
  };

  return (
    <div className="min-h-screen pb-24 font-sans text-primary">
      {/* Header & Search */}
      <header className="pt-12 pb-8 px-6 sticky top-0 bg-background/90 backdrop-blur-md z-10 border-b border-surface">
        <div className="max-w-3xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold tracking-tight">JioSaavn Explorer</h1>
            <button
              onClick={runTestMode}
              className="flex items-center gap-2 text-xs font-medium text-secondary hover:text-primary transition-colors bg-surface px-3 py-1.5 rounded-full"
            >
              <Terminal size={14} />
              Test Mode
            </button>
          </div>

          <form onSubmit={handleSearch} className="relative group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="text-secondary group-focus-within:text-primary transition-colors" size={20} />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs on JioSaavn..."
              className="w-full bg-surface text-primary rounded-2xl py-4 pl-12 pr-6 outline-none border border-transparent focus:border-neutral-700 transition-all shadow-lg placeholder:text-neutral-500 text-lg"
            />
            <button
              type="submit"
              className="absolute inset-y-2 right-2 bg-white text-black px-6 rounded-xl font-medium hover:bg-neutral-200 transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">

        {/* Error State */}
        {error && (
          <div className="bg-red-950/30 border border-red-900/50 text-red-200 p-4 rounded-xl flex items-start gap-3 mb-8 animate-fade-in">
            <AlertCircle className="shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-medium">Something went wrong</h3>
              <p className="text-sm opacity-80 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex gap-4 p-3 rounded-xl bg-surface/50 animate-pulse">
                <div className="w-16 h-16 bg-neutral-800 rounded-lg shrink-0"></div>
                <div className="flex-1 py-2">
                  <div className="h-4 bg-neutral-800 rounded w-3/4 mb-3"></div>
                  <div className="h-3 bg-neutral-800 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {!isLoading && results.length > 0 && (
          <div className="animate-fade-in">
            <h2 className="text-secondary font-medium mb-4 ml-1">Search Results</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((song, idx) => {
                const isThisPlaying = currentlyPlaying?.id === song.id;
                const highResImage = song.image?.find(i => i.quality.includes('500'))?.url ||
                                     song.image?.[song.image.length - 1]?.url;

                return (
                  <div
                    key={song.id}
                    className={`group flex items-center gap-4 p-3 rounded-xl transition-all duration-300 hover:bg-surface cursor-pointer border border-transparent hover:border-neutral-800 ${isThisPlaying ? 'bg-surface border-neutral-700' : ''}`}
                    onClick={() => playSong(song)}
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-neutral-900">
                      <img
                        src={highResImage || '/api/placeholder/64/64'}
                        alt={song.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48cmVjdCB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIGZpbGw9IiMzMzMiLz48dGV4dCB4PSIzMiIgeT0iMzQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSI1NTUiPk5PIEFSVDwvdGV4dD48L3N2Zz4=' }}
                      />
                      <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isThisPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        {isThisPlaying && isPlaying ? (
                          <div className="flex gap-1 items-center h-4">
                            <div className="w-1 h-3 bg-white animate-[pulse_1s_ease-in-out_infinite]"></div>
                            <div className="w-1 h-4 bg-white animate-[pulse_1.2s_ease-in-out_infinite_0.2s]"></div>
                            <div className="w-1 h-2 bg-white animate-[pulse_0.8s_ease-in-out_infinite_0.4s]"></div>
                          </div>
                        ) : (
                          <Play className="text-white fill-white" size={20} />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 pr-4">
                      <h3 className={`font-medium truncate ${isThisPlaying ? 'text-accent' : 'text-primary'}`}>
                        {song.name.replace(/&quot;/g, '"').replace(/&#039;/g, "'")}
                      </h3>
                      <p className="text-sm text-secondary truncate mt-0.5">
                        {song.artists?.primary?.map(a => a.name).join(', ') || 'Unknown Artist'}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500">
                        <span className="truncate max-w-[120px]">{song.album?.name?.replace(/&quot;/g, '"')}</span>
                        <span>•</span>
                        <span>{formatDuration(song.duration)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && results.length === 0 && !error && query && (
          <div className="text-center py-20 text-secondary animate-fade-in">
            <Search className="mx-auto mb-4 opacity-20" size={48} />
            <p>No results found for "{query}"</p>
          </div>
        )}

        {/* Logs Panel */}
        {showLogs && (
          <div className="mt-12 border border-neutral-800 rounded-xl overflow-hidden bg-black animate-fade-in">
            <div className="flex justify-between items-center bg-surface px-4 py-3 border-b border-neutral-800">
              <h3 className="font-medium flex items-center gap-2 text-sm"><Terminal size={16}/> Console Logs</h3>
              <button onClick={() => setShowLogs(false)} className="text-secondary hover:text-primary text-sm">Close</button>
            </div>
            <div className="p-4 h-64 overflow-y-auto font-mono text-xs">
              {logs.length === 0 ? (
                <span className="text-neutral-600">No logs yet...</span>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className={`mb-2 ${
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'warn' ? 'text-yellow-400' :
                    'text-neutral-400'
                  }`}>
                    <span className="text-neutral-600 mr-2">[{log.timestamp}]</span>
                    {log.message}
                    {log.data && (
                      <pre className="mt-1 ml-4 p-2 bg-neutral-900 rounded text-neutral-300 overflow-x-auto text-[10px]">
                        {JSON.stringify(log.data, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Player */}
      {currentlyPlaying && (
        <div className="fixed bottom-0 inset-x-0 bg-surface/95 backdrop-blur-xl border-t border-neutral-800 p-4 transform transition-transform animate-fade-in z-50">
          <div className="max-w-5xl mx-auto flex items-center gap-4">
            <img
              src={currentlyPlaying.image?.find(i => i.quality.includes('150'))?.url || currentlyPlaying.image?.[0]?.url}
              alt="cover"
              className="w-14 h-14 rounded-md object-cover bg-neutral-800"
            />

            <div className="flex-1 min-w-0">
              <h4 className="font-medium truncate">{currentlyPlaying.name.replace(/&quot;/g, '"')}</h4>
              <p className="text-sm text-secondary truncate">{currentlyPlaying.artists?.primary?.map(a => a.name).join(', ')}</p>
            </div>

            <div className="flex items-center gap-4 md:gap-6 pr-2">
              <button
                className="w-12 h-12 flex items-center justify-center bg-white text-black rounded-full hover:scale-105 active:scale-95 transition-all"
                onClick={togglePlayPause}
              >
                {isPlaying ? <Pause size={20} className="fill-black" /> : <Play size={20} className="fill-black ml-1" />}
              </button>
            </div>

            <audio
              ref={audioRef}
              onEnded={() => setIsPlaying(false)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={(e) => {
                addLog('Audio playback error', 'error', e);
                setIsPlaying(false);
              }}
              className="hidden"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
