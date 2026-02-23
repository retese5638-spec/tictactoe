import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Settings, RefreshCw, Trophy, Skull, BrainCircuit, AlertTriangle, User, Coins, Gift, CheckCircle, ShoppingCart, ListOrdered, Zap, Crosshair, Lightbulb, XCircle } from 'lucide-react';

const ZORLUKLAR = ['Kolay', 'Orta', 'Zor', 'İmkansız', 'Kumru'];

const MARKET_ITEMS = [
  { id: 'destroy', name: 'Nükleer Vuruş', desc: "Rastgele bir 'O' taşını yok eder.", cost: 200, icon: Crosshair },
  { id: 'freeze', name: 'Zamanı Dondur', desc: "Yapay zekanın sıradaki hamlesini atlar.", cost: 300, icon: Zap },
  { id: 'hint', name: 'Kumru Gözü', desc: "Oynanabilecek mantıklı bir hamleyi işaretler.", cost: 150, icon: Lightbulb },
];

const FAKE_LEADERBOARD = [
  { name: "Kumru_Avcisi", score: 9999 },
  { name: "Neo", score: 8500 },
  { name: "XOX_Master", score: 5400 },
  { name: "ProGamer", score: 3200 },
  { name: "Cemil", score: 1500 },
];

export default function XOXGame() {
  const [size, setSize] = useState(3);
  const [difficulty, setDifficulty] = useState('Kumru');
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true); // Oyuncu: X, AI: O
  const [winnerInfo, setWinnerInfo] = useState(null); // { winner, line }
  const [isThinking, setIsThinking] = useState(false);

  // --- GÜNLÜK ÖDÜL SİSTEMİ STATELERİ ---
  const [coins, setCoins] = useState(0);
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');

  // --- EKLENEN YENİ STATELER (Market & Sıralama & Hileler) ---
  const [powerUps, setPowerUps] = useState({ destroy: 0, freeze: 0, hint: 0 });
  const [showMarket, setShowMarket] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [hintCell, setHintCell] = useState(null);
  const [aiFrozen, setAiFrozen] = useState(false);
  const [playerScore, setPlayerScore] = useState(0);

  // --- İSTATİSTİKLER ---
  const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 });

  // Kazanma koşulu: Her yönde 3 tane hizalama (Sabit)
  const winLen = 3;

  // Tahtayı sıfırlama
  const resetGame = useCallback((newSize = size) => {
    setSize(newSize);
    setBoard(Array(newSize * newSize).fill(null));
    setXIsNext(true);
    setWinnerInfo(null);
    setIsThinking(false);
  }, [size]);

  // Boyut değiştiğinde oyunu sıfırla
  const handleSizeChange = (e) => {
    const newSize = parseInt(e.target.value);
    resetGame(newSize);
  };

  // Kazananı kontrol etme fonksiyonu (Tüm tahtayı tarar)
  const checkWinner = useCallback((squares) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let idx = y * size + x;
        if (!squares[idx]) continue;
        let token = squares[idx];

        // Yatay Kontrol (Sağa doğru)
        if (x <= size - winLen) {
          let win = true;
          let line = [];
          for (let i = 0; i < winLen; i++) {
            if (squares[y * size + (x + i)] !== token) { win = false; break; }
            line.push(y * size + (x + i));
          }
          if (win) return { winner: token, line };
        }
        // Dikey Kontrol (Aşağı doğru)
        if (y <= size - winLen) {
          let win = true;
          let line = [];
          for (let i = 0; i < winLen; i++) {
            if (squares[(y + i) * size + x] !== token) { win = false; break; }
            line.push((y + i) * size + x);
          }
          if (win) return { winner: token, line };
        }
        // Çapraz Kontrol (Aşağı-Sağ)
        if (x <= size - winLen && y <= size - winLen) {
          let win = true;
          let line = [];
          for (let i = 0; i < winLen; i++) {
            if (squares[(y + i) * size + (x + i)] !== token) { win = false; break; }
            line.push((y + i) * size + (x + i));
          }
          if (win) return { winner: token, line };
        }
        // Çapraz Kontrol (Yukarı-Sağ)
        if (x <= size - winLen && y >= winLen - 1) {
          let win = true;
          let line = [];
          for (let i = 0; i < winLen; i++) {
            if (squares[(y - i) * size + (x + i)] !== token) { win = false; break; }
            line.push((y - i) * size + (x + i));
          }
          if (win) return { winner: token, line };
        }
      }
    }
    if (!squares.includes(null)) return { winner: 'Draw', line: [] };
    return null;
  }, [size, winLen]);

  // --- YENİ VERİ KAYDETME FONKSİYONU ---
  const saveData = useCallback((newCoins, newPowerUps, newScore, newStats) => {
    try {
      const savedData = JSON.parse(localStorage.getItem('kumru_game_data') || '{}');
      localStorage.setItem('kumru_game_data', JSON.stringify({
        ...savedData,
        coins: newCoins !== undefined ? newCoins : coins,
        powerUps: newPowerUps !== undefined ? newPowerUps : powerUps,
        playerScore: newScore !== undefined ? newScore : playerScore,
        stats: newStats !== undefined ? newStats : stats
      }));
    } catch (e) {}
  }, [coins, powerUps, playerScore, stats]);

  // Oyuncu Hamlesi
  const handleClick = (i) => {
    if (board[i] || winnerInfo || !xIsNext || isThinking) return;

    const newBoard = [...board];
    newBoard[i] = 'X';
    setBoard(newBoard);
    setXIsNext(false);
    setHintCell(null); // Hamle yapıldığında ipucunu temizle

    const result = checkWinner(newBoard);
    if (result) {
      setWinnerInfo(result);
      
      let newStats = { ...stats };
      let newCoins = coins;
      let newScore = playerScore;

      if (result.winner === 'X') {
        newStats.wins += 1;
        const earnedCoins = difficulty === 'Kumru' ? 300 : difficulty === 'İmkansız' ? 200 : 100;
        newCoins += earnedCoins;
        newScore += earnedCoins;
        setRewardMessage(`+${earnedCoins} Jeton Kazandın!`);
        setTimeout(() => setRewardMessage(''), 3000);
      } else if (result.winner === 'O') {
        newStats.losses += 1;
      } else {
        newStats.draws += 1;
      }

      setStats(newStats);
      setCoins(newCoins);
      setPlayerScore(newScore);
      saveData(newCoins, powerUps, newScore, newStats);
    }
  };

  // --- GÜNLÜK ÖDÜL VE YÜKLEME MANTIĞI ---
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('kumru_game_data');
      if (savedData) {
        const parsed = JSON.parse(savedData);
        setCoins(parsed.coins || 0);
        if (parsed.powerUps) setPowerUps(parsed.powerUps);
        if (parsed.playerScore) setPlayerScore(parsed.playerScore);
        if (parsed.stats) setStats(parsed.stats);
        
        const today = new Date().toDateString();
        if (parsed.lastClaimDate !== today) {
          setCanClaimDaily(true);
        }
      } else {
        setCanClaimDaily(true);
      }
    } catch (e) {
      console.error("Local storage hatası", e);
    }
  }, []);

  const handleClaimReward = () => {
    if (!canClaimDaily) return;
    const newCoins = coins + 100;
    setCoins(newCoins);
    setCanClaimDaily(false);
    setRewardMessage('100 Jeton Kazanıldı!');
    setTimeout(() => setRewardMessage(''), 3000);
    
    try {
      const savedData = JSON.parse(localStorage.getItem('kumru_game_data') || '{}');
      localStorage.setItem('kumru_game_data', JSON.stringify({
        ...savedData,
        coins: newCoins,
        lastClaimDate: new Date().toDateString()
      }));
    } catch (e) {}
  };

  // --- MARKET VE HİLE KULLANIMI ---
  const buyItem = (item) => {
    if (coins >= item.cost) {
      const newCoins = coins - item.cost;
      const newPowerUps = { ...powerUps, [item.id]: powerUps[item.id] + 1 };
      setCoins(newCoins);
      setPowerUps(newPowerUps);
      saveData(newCoins, newPowerUps, playerScore);
    }
  };

  const usePowerUp = (id) => {
    if (powerUps[id] <= 0 || winnerInfo || !xIsNext) return;
    
    const newPowerUps = { ...powerUps, [id]: powerUps[id] - 1 };
    setPowerUps(newPowerUps);
    saveData(coins, newPowerUps, playerScore);

    if (id === 'destroy') {
      // Rastgele bir O taşını sil
      const oIndices = board.map((c, i) => c === 'O' ? i : null).filter(i => i !== null);
      if (oIndices.length > 0) {
        const randIdx = oIndices[Math.floor(Math.random() * oIndices.length)];
        const newBoard = [...board];
        newBoard[randIdx] = null;
        setBoard(newBoard);
      }
    } else if (id === 'freeze') {
      // AI sırasını dondur
      setAiFrozen(true);
      setRewardMessage("Dondurucu Aktif!");
      setTimeout(() => setRewardMessage(''), 2000);
    } else if (id === 'hint') {
      // Basit bir ipucu: rastgele boş bir alan (AI mantığı eklenebilir)
      const emptyIndices = board.map((c, i) => c === null ? i : null).filter(i => i !== null);
      if (emptyIndices.length > 0) {
        setHintCell(emptyIndices[Math.floor(Math.random() * emptyIndices.length)]);
        setTimeout(() => setHintCell(null), 3000);
      }
    }
  };

  // --- YAPAY ZEKA (AI) MANTIĞI ---

  // 3x3 için kusursuz Minimax Algoritması (İmkansız ve Kumru zorluklarında asla kaybetmez)
  const minimax = (squares, depth, isMaximizing) => {
    const result = checkWinner(squares);
    if (result) {
      if (result.winner === 'O') return 10 - depth;
      if (result.winner === 'X') return depth - 10;
      return 0;
    }

    if (isMaximizing) {
      let bestScore = -Infinity;
      for (let i = 0; i < squares.length; i++) {
        if (!squares[i]) {
          squares[i] = 'O';
          let score = minimax(squares, depth + 1, false);
          squares[i] = null;
          bestScore = Math.max(score, bestScore);
        }
      }
      return bestScore;
    } else {
      let bestScore = Infinity;
      for (let i = 0; i < squares.length; i++) {
        if (!squares[i]) {
          squares[i] = 'X';
          let score = minimax(squares, depth + 1, true);
          squares[i] = null;
          bestScore = Math.min(score, bestScore);
        }
      }
      return bestScore;
    }
  };

  // Büyük tahtalar için Gelişmiş Sezgisel (Heuristic) Değerlendirme Fonksiyonu
  const evaluateCell = (squares, index, aiToken, humanToken) => {
    let attackScore = 0;
    let defenseScore = 0;

    const x = index % size;
    const y = Math.floor(index / size);
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]]; // Yatay, Dikey, Çaprazlar

    for (let [dx, dy] of dirs) {
      // winLen uzunluğundaki pencereleri tara
      for (let offset = 0; offset < winLen; offset++) {
        let startX = x - offset * dx;
        let startY = y - offset * dy;
        let validWindow = true;
        let aiCount = 0;
        let humanCount = 0;

        for (let i = 0; i < winLen; i++) {
          let cx = startX + i * dx;
          let cy = startY + i * dy;

          if (cx < 0 || cx >= size || cy < 0 || cy >= size) {
            validWindow = false;
            break;
          }

          let cIdx = cy * size + cx;
          if (cIdx !== index) {
            if (squares[cIdx] === aiToken) aiCount++;
            else if (squares[cIdx] === humanToken) humanCount++;
          }
        }

        if (validWindow) {
          // Saldırı: Eğer AI buraya oynarsa ne olur?
          if (humanCount === 0) {
            if (aiCount + 1 === winLen) attackScore += 10000000; // Kazanma hamlesi
            else attackScore += Math.pow(10, aiCount + 1);
          }
          // Savunma: Eğer İnsan buraya oynarsa ne olur? (Engelleme)
          if (aiCount === 0) {
            if (humanCount + 1 === winLen) defenseScore += 10000000; // Acil engel!
            else defenseScore += Math.pow(10, humanCount + 1);
          }
        }
      }
    }

    // Zorluğa göre savunma/saldırı çarpanları
    let defMult = 1.0;
    if (difficulty === 'Kolay') return Math.random() * 10;
    if (difficulty === 'Orta') {
      if (attackScore >= 10000000) return 10000000;
      if (defenseScore >= 10000000) return 9000000;
      return attackScore + (Math.random() * 50);
    }
    if (difficulty === 'Zor') defMult = 1.2;
    if (difficulty === 'İmkansız') defMult = 1.5;
    if (difficulty === 'Kumru') defMult = 2.5; // Kumru hiper-savunmacıdır, kaybetmemeye odaklanır.

    let centerBonus = 0;
    // Kumru ve İmkansız için tahtanın merkezine yakın olma bonusu (Özel Strateji)
    if (difficulty === 'Kumru' || difficulty === 'İmkansız') {
      const centerX = size / 2;
      const centerY = size / 2;
      const dist = Math.abs(x - centerX) + Math.abs(y - centerY);
      centerBonus = (size - dist) * 5;
    }

    return attackScore + (defenseScore * defMult) + centerBonus;
  };

  // AI'nin en iyi hamleyi bulması
  const getAiMove = () => {
    let emptyCells = [];
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) emptyCells.push(i);
    }

    if (emptyCells.length === 0) return null;

    // 1. Kolay Zorluk: Tamamen rastgele
    if (difficulty === 'Kolay') {
      return emptyCells[Math.floor(Math.random() * emptyCells.length)];
    }

    // 2. 3x3 Tahtada Kumru ve İmkansız için kusursuz Minimax
    if (size === 3 && (difficulty === 'Kumru' || difficulty === 'İmkansız')) {
      // Eğer tahta boşsa ortayı al (hızlandırmak için)
      if (emptyCells.length === 9) return 4;

      let bestScore = -Infinity;
      let move = emptyCells[0];
      for (let i = 0; i < emptyCells.length; i++) {
        let idx = emptyCells[i];
        board[idx] = 'O';
        let score = minimax(board, 0, false);
        board[idx] = null;
        if (score > bestScore) {
          bestScore = score;
          move = idx;
        }
      }
      return move;
    }

    // 3. Büyük Tahtalar veya Diğer Zorluklar için Sezgisel Motor (Kumru'nun ana zekası)
    
    // Optimizasyon: Tahta tamamen boşsa ortayı oyna
    if (emptyCells.length === board.length) {
      return Math.floor(size / 2) * size + Math.floor(size / 2);
    }

    let bestScore = -Infinity;
    let bestMoves = [];

    for (let i = 0; i < emptyCells.length; i++) {
      const idx = emptyCells[i];
      const score = evaluateCell(board, idx, 'O', 'X');

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [idx];
      } else if (score === bestScore) {
        bestMoves.push(idx);
      }
    }

    // Eşit değerdeki hamlelerden rastgele birini seç
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  };

  // AI Hamlesini Tetikleme Effect'i
  useEffect(() => {
    if (!xIsNext && !winnerInfo) {
      if (aiFrozen) {
        // Eğer Kumru dondurulmuşsa hamle yapamaz, sıra oyuncuya geçer
        setRewardMessage("Kumru'nun Sırası Atlandı!");
        setTimeout(() => setRewardMessage(''), 2500);
        setAiFrozen(false);
        setXIsNext(true);
        return;
      }

      setIsThinking(true);
      // AI'ye "düşünme" efekti vermek için timeout
      const timer = setTimeout(() => {
        const move = getAiMove();
        if (move !== null) {
          const newBoard = [...board];
          newBoard[move] = 'O';
          setBoard(newBoard);
          setXIsNext(true);
          
          const result = checkWinner(newBoard);
          if (result) {
            setWinnerInfo(result);
            let newStats = { ...stats };
            if (result.winner === 'X') newStats.wins += 1;
            else if (result.winner === 'O') newStats.losses += 1;
            else newStats.draws += 1;
            setStats(newStats);
            saveData(coins, powerUps, playerScore, newStats);
          }
        }
        setIsThinking(false);
      }, difficulty === 'Kumru' ? 400 : 100);

      return () => clearTimeout(timer);
    }
  }, [xIsNext, winnerInfo, board, difficulty, size, aiFrozen, stats, coins, powerUps, playerScore, saveData]);

  // Hücre boyutu hesaplama
  const fontSize = size <= 5 ? 'text-3xl sm:text-4xl' : size <= 10 ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm font-bold';

  // Tema Renkleri
  const isKumru = difficulty === 'Kumru';
  const themeGlow = isKumru ? 'shadow-[0_0_30px_rgba(239,68,68,0.3)]' : 'shadow-2xl';
  const aiColorText = isKumru ? 'text-red-500' : 'text-orange-500';
  const aiColorBg = isKumru ? 'bg-red-500' : 'bg-orange-500';

  return (
    <div className={`min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans transition-colors duration-500 ${isKumru ? 'bg-gray-950/95' : ''}`}>
      
      {/* Üst Header */}
      <header className="flex flex-wrap items-center justify-between p-4 md:p-6 border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm z-10 gap-4">
        <div className="flex items-center gap-3">
          {isKumru ? <Skull className="w-8 h-8 text-red-500 animate-pulse" /> : <Settings className="w-8 h-8 text-blue-500" />}
          <div>
            <h1 className={`text-2xl md:text-3xl font-black tracking-wider uppercase ${isKumru ? 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'text-white'}`}>
              KUMRU
            </h1>
            <p className="text-xs text-gray-400 font-medium">Hedef: {winLen} Yanyana Getir</p>
          </div>
        </div>

        {/* Orta Üst: Günlük Ödül & Market & Sıralama */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <button 
            onClick={() => setShowLeaderboard(true)}
            className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/20 px-3 py-1.5 rounded-full transition-colors active:scale-95"
          >
            <ListOrdered className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline font-bold text-indigo-400 text-sm">Sıralama</span>
          </button>

          <button 
            onClick={() => setShowMarket(true)}
            className="flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 px-3 py-1.5 rounded-full transition-colors active:scale-95"
          >
            <ShoppingCart className="w-4 h-4 text-blue-400" />
            <span className="hidden sm:inline font-bold text-blue-400 text-sm">Market</span>
          </button>

          <div className="flex items-center gap-1 sm:gap-2 bg-yellow-500/10 border border-yellow-500/30 px-2 sm:px-3 py-1.5 rounded-full">
            <Coins className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />
            <span className="font-bold text-yellow-500 text-sm sm:text-base">{coins}</span>
          </div>
          
          {canClaimDaily ? (
            <button 
              onClick={handleClaimReward}
              className="flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white px-2 sm:px-3 py-1.5 rounded-full font-bold shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all active:scale-95 text-xs sm:text-sm"
            >
              <Gift className="w-4 h-4" />
              <span className="hidden sm:inline">Günlük Ödül</span>
            </button>
          ) : rewardMessage ? (
            <span className="text-green-400 text-xs sm:text-sm font-bold flex items-center gap-1 animate-pulse">
              <CheckCircle className="w-4 h-4" /> {rewardMessage}
            </span>
          ) : null}
        </div>

        {/* Sağ Üst: Grid Size Selector */}
        <div className="flex items-center gap-2 bg-gray-800 rounded-lg p-1.5 border border-gray-700">
          <label className="text-sm font-semibold text-gray-300 px-2 hidden sm:block">Tahta:</label>
          <select 
            value={size} 
            onChange={handleSizeChange}
            className="bg-gray-900 text-white text-sm rounded cursor-pointer outline-none p-1 border border-gray-700 hover:border-blue-500 transition-colors"
          >
            {[...Array(18)].map((_, i) => {
              const val = i + 3;
              return <option key={val} value={val}>{val}x{val}</option>;
            })}
          </select>
        </div>
      </header>

      {/* Ana Oyun Alanı */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 overflow-hidden relative">
        
        {/* --- İSTATİSTİKLER --- */}
        <div className="mb-4 flex gap-3 sm:gap-6 text-xs sm:text-sm font-black bg-gray-900/80 px-4 sm:px-6 py-2 rounded-full border border-gray-800 shadow-lg">
          <span className="text-green-500">KAZANMA: {stats.wins}</span>
          <span className="text-red-500">KAYBETME: {stats.losses}</span>
          <span className="text-gray-400">BERABERE: {stats.draws}</span>
        </div>

        {/* Durum Göstergesi */}
        {!winnerInfo ? (
          <div className="mb-6 flex items-center gap-4 bg-gray-900/80 px-6 py-3 rounded-full border border-gray-800">
            <div className={`flex items-center gap-2 ${xIsNext ? 'text-blue-400 font-bold scale-110' : 'text-gray-500 opacity-50'} transition-all`}>
              <User className="w-5 h-5" /> Sen (X)
            </div>
            <div className="text-gray-600 font-black">VS</div>
            <div className={`flex items-center gap-2 ${!xIsNext ? `${aiColorText} font-bold scale-110` : 'text-gray-500 opacity-50'} transition-all`}>
              <BrainCircuit className="w-5 h-5" /> {difficulty} (O)
            </div>
          </div>
        ) : (
          <div className={`mb-6 flex items-center gap-3 px-8 py-4 rounded-xl border animate-bounce-short ${
            winnerInfo.winner === 'X' ? 'bg-blue-900/30 border-blue-500 text-blue-400' : 
            winnerInfo.winner === 'O' ? `${isKumru ? 'bg-red-900/30 border-red-500 text-red-400' : 'bg-orange-900/30 border-orange-500 text-orange-400'}` : 
            'bg-gray-800 border-gray-500 text-gray-300'
          }`}>
            <Trophy className="w-6 h-6" />
            <span className="text-xl font-black tracking-wide">
              {winnerInfo.winner === 'X' ? 'KAZANDIN!' : 
               winnerInfo.winner === 'O' ? (isKumru ? 'KUMRU SENİ YOK ETTİ.' : 'YAPAY ZEKA KAZANDI!') : 
               'BERABERE!'}
            </span>
          </div>
        )}

        {/* --- HİLE ÇUBUĞU (POWER-UPS) --- */}
        {!winnerInfo && (
          <div className="mb-4 flex gap-3">
            {MARKET_ITEMS.map(item => {
              const count = powerUps[item.id] || 0;
              const Icon = item.icon;
              return (
                <button
                  key={`use-${item.id}`}
                  onClick={() => usePowerUp(item.id)}
                  disabled={count <= 0 || !xIsNext}
                  className={`relative flex items-center justify-center p-3 rounded-xl border-2 transition-all active:scale-95 ${
                    count > 0 && xIsNext 
                      ? 'border-purple-500 bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.4)] cursor-pointer' 
                      : 'border-gray-800 bg-gray-900/50 text-gray-600 cursor-not-allowed'
                  }`}
                  title={item.name}
                >
                  <Icon className="w-6 h-6" />
                  {count > 0 && (
                    <span className="absolute -top-2 -right-2 bg-purple-600 text-white text-xs font-black w-5 h-5 flex items-center justify-center rounded-full border border-gray-900">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Oyun Tahtası - Ekrana Tam Uyumlu Responsive */}
        <div className="relative w-full max-w-[95vw] sm:max-w-[80vw] md:max-w-[55vh] lg:max-w-[60vh] aspect-square mx-auto p-1 sm:p-2 rounded-xl">
          <div 
            className={`grid h-full w-full bg-gray-800 border-4 ${isKumru ? 'border-red-900/50' : 'border-gray-800'} rounded-lg overflow-hidden ${themeGlow} transition-all duration-500`}
            style={{ 
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
              gap: size > 10 ? '1px' : '2px' 
            }}
          >
            {board.map((cell, idx) => {
              const isWinningCell = winnerInfo?.line.includes(idx);
              const isHinted = hintCell === idx;
              const xPos = idx % size;
              const yPos = Math.floor(idx / size);
              const checkerBg = (xPos + yPos) % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/80';
              
              return (
                <button
                  key={idx}
                  onClick={() => handleClick(idx)}
                  disabled={!!cell || !!winnerInfo || !xIsNext}
                  className={`
                    w-full h-full flex items-center justify-center ${fontSize} transition-all duration-200
                    touch-manipulation /* Dokunmatik Ekran Optimizasyonu */
                    ${checkerBg} hover:bg-gray-700 active:scale-95
                    ${!cell && !winnerInfo && xIsNext ? 'cursor-pointer' : 'cursor-default'}
                    ${isWinningCell ? (cell === 'X' ? 'bg-blue-600/40 shadow-[inset_0_0_15px_rgba(59,130,246,0.5)]' : isKumru ? 'bg-red-600/40 shadow-[inset_0_0_15px_rgba(239,68,68,0.5)]' : 'bg-orange-600/40 shadow-[inset_0_0_15px_rgba(249,115,22,0.5)]') : ''}
                    ${isHinted ? 'bg-purple-600/50 shadow-[inset_0_0_20px_rgba(168,85,247,0.8)] animate-pulse' : ''}
                  `}
                >
                  {cell && (
                    <span className={`
                      ${cell === 'X' ? 'text-blue-500' : aiColorText}
                      ${isWinningCell ? 'animate-pulse scale-110 drop-shadow-lg' : ''}
                      transform transition-transform
                    `}>
                      {cell}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Alt Footer */}
      <footer className="p-4 border-t border-gray-800 bg-gray-900 flex items-center justify-between gap-4 flex-wrap z-10">
        
        {/* Sol Alt: Zorluk Seçici (Geri Eklendi) */}
        <div className="flex items-center gap-2 relative group">
          <div className={`absolute -inset-1 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200 ${isKumru ? 'bg-red-600' : 'bg-blue-600'}`}></div>
          <div className="relative flex items-center gap-2 bg-gray-950 px-3 py-2 rounded-lg border border-gray-700">
            <BrainCircuit className={`w-5 h-5 ${isKumru ? 'text-red-500' : 'text-gray-400'}`} />
            <select 
              value={difficulty} 
              onChange={(e) => setDifficulty(e.target.value)}
              className={`bg-transparent text-sm font-bold outline-none cursor-pointer appearance-none pr-4 ${
                difficulty === 'Kumru' ? 'text-red-500 uppercase tracking-widest drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]' : 
                difficulty === 'İmkansız' ? 'text-purple-400' : 
                'text-gray-200'
              }`}
            >
              {ZORLUKLAR.map(z => <option key={z} value={z} className="bg-gray-900 text-white">{z}</option>)}
            </select>
          </div>
        </div>

        {/* Sağ Alt: Sıfırlama Butonu */}
        <button 
          onClick={() => resetGame()}
          className="flex items-center gap-2 px-5 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg font-semibold transition-all active:scale-95 border border-gray-700 hover:border-gray-500"
        >
          <RefreshCw className={`w-4 h-4 ${winnerInfo ? 'animate-spin-slow' : ''}`} />
          <span className="hidden sm:inline">Yeniden Başlat</span>
        </button>
      </footer>

      {/* --- MARKET MODALI --- */}
      {showMarket && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setShowMarket(false)}>
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowMarket(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-black mb-1 flex items-center gap-2 text-white">
              <ShoppingCart className="text-blue-500" /> Gizli Market
            </h2>
            <p className="text-gray-400 text-sm mb-6">Kumru'yu yenmek için hileler ve taktikler satın al. (Şu anki Jeton: <strong className="text-yellow-500">{coins}</strong>)</p>
            
            <div className="space-y-3">
              {MARKET_ITEMS.map(item => {
                const Icon = item.icon;
                const canAfford = coins >= item.cost;
                return (
                  <div key={item.id} className="flex items-center justify-between bg-gray-800/50 p-3 rounded-xl border border-gray-700/50">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-900 rounded-lg text-blue-400"><Icon className="w-5 h-5" /></div>
                      <div>
                        <h3 className="font-bold text-gray-100 text-sm">{item.name}</h3>
                        <p className="text-xs text-gray-500 leading-tight">{item.desc}</p>
                        <p className="text-xs text-purple-400 font-semibold mt-0.5">Sahip olunan: {powerUps[item.id] || 0}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => buyItem(item)}
                      disabled={!canAfford}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                        canAfford 
                          ? 'bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30 active:scale-95 border border-yellow-500/50' 
                          : 'bg-gray-800 text-gray-600 cursor-not-allowed border border-gray-700'
                      }`}
                    >
                      <Coins className="w-3 h-3" /> {item.cost}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- SIRALAMA (LEADERBOARD) MODALI --- */}
      {showLeaderboard && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setShowLeaderboard(false)}>
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowLeaderboard(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-black mb-1 flex items-center gap-2 text-white">
              <Trophy className="text-indigo-500" /> Sıralama
            </h2>
            <p className="text-gray-400 text-sm mb-6">Dünya çapındaki en iyi Kumru avcıları.</p>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-indigo-900/30 p-3 rounded-xl border border-indigo-500/30 mb-4 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
                <span className="font-bold text-indigo-300">Senin Skorun:</span>
                <span className="font-black text-indigo-400">{playerScore}</span>
              </div>

              {FAKE_LEADERBOARD.map((player, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 px-3 bg-gray-800/40 rounded-lg border border-gray-800">
                  <div className="flex items-center gap-3">
                    <span className={`font-black text-sm ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-amber-600' : 'text-gray-600'}`}>
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-gray-200 text-sm">{player.name}</span>
                  </div>
                  <span className="font-bold text-gray-400 text-sm">{player.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Global Style for scrollbar hiding */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(31, 41, 55, 0.5); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(75, 85, 99, 0.8); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(107, 114, 128, 1); }
        .animate-spin-slow { animation: spin 3s linear infinite; }
        .animate-bounce-short { animation: bounce 1s ease-in-out 2; }
      `}} />
    </div>
  );
}