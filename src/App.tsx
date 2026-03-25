/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, Trophy, RefreshCw, CheckCircle2, XCircle, MapPin, Clock } from 'lucide-react';
import { COUNTRIES, Country } from './constants';

const WORLD_JSON_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

export default function App() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [worldData, setWorldData] = useState<any>(null);
  const [currentCountry, setCurrentCountry] = useState<Country | null>(null);
  const [options, setOptions] = useState<Country[]>([]);
  const [score, setScore] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; countryName: string } | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [loading, setLoading] = useState(true);
  const [questionQueue, setQuestionQueue] = useState<Country[]>([]);
  const [timeLeft, setTimeLeft] = useState(5);
  const [timerActive, setTimerActive] = useState(false);

  const MAX_QUESTIONS = 40;
  const TIME_PER_QUESTION = 5;

  // Timer logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timerActive && timeLeft > 0 && !feedback && !isGameOver) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerActive && !feedback) {
      handleTimeOut();
    }
    return () => clearInterval(timer);
  }, [timerActive, timeLeft, feedback, isGameOver]);

  const handleTimeOut = () => {
    if (feedback || isGameOver) return;
    
    const nextTotal = totalQuestions + 1;
    setTotalQuestions(nextTotal);
    setFeedback({ isCorrect: false, countryName: currentCountry?.chineseName || '' });
    setTimerActive(false);

    setTimeout(() => {
      if (nextTotal >= MAX_QUESTIONS) {
        setIsGameOver(true);
      } else {
        startNewQuestion(questionQueue, nextTotal);
      }
    }, 2000);
  };

  // Initialize map data
  useEffect(() => {
    fetch(WORLD_JSON_URL)
      .then(res => res.json())
      .then(data => {
        setWorldData(data);
        setLoading(false);
      })
      .catch(err => console.error('Failed to load map data:', err));
  }, []);

  const startNewQuestion = (queue: Country[], currentCount: number) => {
    if (currentCount >= MAX_QUESTIONS || queue.length === 0) {
      setIsGameOver(true);
      return;
    }

    const nextCountry = queue[0];
    const remainingQueue = queue.slice(1);
    
    setQuestionQueue(remainingQueue);
    setCurrentCountry(nextCountry);

    // Generate 4 options including the correct one
    const otherCountries = COUNTRIES.filter(c => c.id !== nextCountry.id);
    const shuffledOthers = [...otherCountries].sort(() => 0.5 - Math.random());
    const selectedOptions = [nextCountry, ...shuffledOthers.slice(0, 3)].sort(() => 0.5 - Math.random());
    
    setOptions(selectedOptions);
    setFeedback(null);
    setTimeLeft(TIME_PER_QUESTION);
    setTimerActive(true);
  };

  const handleStartGame = () => {
    const shuffled = [...COUNTRIES].sort(() => 0.5 - Math.random());
    setScore(0);
    setTotalQuestions(0);
    setGameStarted(true);
    setIsGameOver(false);
    startNewQuestion(shuffled, 0);
  };

  const handleAnswer = (selected: Country) => {
    if (feedback || isGameOver) return;

    const isCorrect = selected.id === currentCountry?.id;
    if (isCorrect) setScore(s => s + 1);
    setTimerActive(false);
    const nextTotal = totalQuestions + 1;
    setTotalQuestions(nextTotal);
    setFeedback({ isCorrect, countryName: currentCountry?.chineseName || '' });

    setTimeout(() => {
      if (nextTotal >= MAX_QUESTIONS) {
        setIsGameOver(true);
      } else {
        startNewQuestion(questionQueue, nextTotal);
      }
    }, 2000);
  };

  // Render Map
  useEffect(() => {
    if (!worldData || !svgRef.current) return;

    const width = 800;
    const height = 500;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const projection = d3.geoNaturalEarth1()
      .scale(150)
      .translate([width / 2, height / 2]);

    const path = d3.geoPath().projection(projection);

    const countries = topojson.feature(worldData, worldData.objects.countries) as any;

    // Draw all countries
    svg.append('g')
      .selectAll('path')
      .data(countries.features)
      .enter()
      .append('path')
      .attr('d', path)
      .attr('fill', (d: any) => {
        // Find if this country is the current one
        // Note: topojson-client uses numeric IDs or ISO codes depending on the source.
        // countries-110m.json usually has numeric IDs in 'id' property.
        // We need to map our ISO codes to these IDs or use properties.
        // For simplicity, let's assume the data has ISO codes in properties or id.
        // Actually, world-atlas 110m uses numeric IDs.
        // We might need a mapping or a different source.
        // Let's try to match by name or ID if possible.
        return '#f3f4f6';
      })
      .attr('stroke', '#d1d5db')
      .attr('stroke-width', 0.5);

    // Highlight current country
    if (currentCountry) {
      // Find the feature for the current country
      // Since we are using ISO codes, we need to find the feature that matches.
      // Most world-atlas files have numeric IDs. We'll try to find by ID if it's numeric
      // or use a more robust mapping.
      // For this demo, let's use a trick: d.id is often the numeric ISO code.
      // We'll use a small helper to match.
      
      svg.selectAll('path')
        .filter((d: any) => {
          // This is a bit tricky without a full mapping.
          // Let's assume we can find it.
          return false; // Placeholder
        })
        .attr('fill', '#3b82f6');
    }

  }, [worldData, currentCountry]);

  // Better Map Rendering with proper ISO mapping
  // Since world-atlas 110m uses numeric IDs, I'll use a different approach or a mapping.
  // Actually, let's use a GeoJSON that has ISO codes.
  // Or I can just draw the specific country by filtering the features.

  const mapContent = useMemo(() => {
    if (!worldData) return null;

    const width = 800;
    const height = 450;
    const projection = d3.geoNaturalEarth1()
      .scale(140)
      .translate([width / 2, height / 2 + 20]);

    const pathGenerator = d3.geoPath().projection(projection);
    const features = (topojson.feature(worldData, worldData.objects.countries) as any).features;

    return (
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-auto bg-slate-50 rounded-xl shadow-inner border border-slate-200"
      >
        <g>
          {features.map((feature: any) => {
            const isTarget = currentCountry && (
              // Try to match ISO numeric or string ID
              feature.id === currentCountry.id || 
              feature.properties?.name === currentCountry.name ||
              // Some maps use numeric IDs
              feature.id === getNumericId(currentCountry.id)
            );

            return (
              <path
                key={feature.id || feature.properties?.name}
                d={pathGenerator(feature) || ''}
                fill={isTarget ? '#EF4444' : '#FFFFFF'}
                stroke="#CBD5E1"
                strokeWidth="0.5"
                className="transition-colors duration-500"
              />
            );
          })}
        </g>
      </svg>
    );
  }, [worldData, currentCountry]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Globe className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">載入地圖中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200">
              <Globe className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">世界地圖大挑戰</h1>
              <p className="text-slate-500 text-sm">找出地圖中塗上紅色的國家是哪一個？</p>
            </div>
          </div>

          {gameStarted && (
            <div className="flex items-center gap-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              {!isGameOver && (
                <>
                  <div className="text-center min-w-[60px]">
                    <p className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">剩餘時間</p>
                    <div className="flex items-center justify-center gap-1">
                      <Clock className={`w-4 h-4 ${timeLeft <= 2 ? 'text-rose-500' : 'text-blue-600'}`} />
                      <span className={`text-xl font-black ${timeLeft <= 2 ? 'text-rose-500 animate-pulse' : 'text-blue-600'}`}>
                        {timeLeft}s
                      </span>
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-100" />
                </>
              )}
              <div className="text-center">
                <p className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">分數</p>
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span className="text-xl font-black text-slate-700">{score}</span>
                </div>
              </div>
              <div className="w-px h-8 bg-slate-100" />
              <div className="text-center">
                <p className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">題數</p>
                <span className="text-xl font-black text-slate-700">{totalQuestions}</span>
              </div>
            </div>
          )}
        </header>

        {!gameStarted ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-8 md:p-12 shadow-xl shadow-slate-200/50 border border-slate-100 text-center"
          >
            <div className="max-w-2xl mx-auto">
              <div className="mb-8 relative inline-block">
                <div className="absolute -inset-4 bg-blue-100 rounded-full blur-2xl opacity-50 animate-pulse" />
                <MapPin className="w-20 h-20 text-blue-600 relative" />
              </div>
              <h2 className="text-3xl font-bold mb-4 text-slate-800">準備好測試你的地理知識了嗎？</h2>
              <p className="text-slate-600 mb-10 text-lg leading-relaxed">
                遊戲中會隨機選出一個國家並在世界地圖上標示為紅色。
                請從選項中選出正確的國家名稱。
              </p>
              <button
                onClick={handleStartGame}
                className="group relative inline-flex items-center justify-center px-10 py-4 font-bold text-white transition-all duration-200 bg-blue-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
              >
                開始挑戰
              </button>
            </div>
          </motion.div>
        ) : isGameOver ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-8 md:p-12 shadow-xl shadow-slate-200/50 border border-slate-100 text-center"
          >
            <div className="max-w-2xl mx-auto">
              <div className="mb-8 relative inline-block">
                <div className="absolute -inset-4 bg-amber-100 rounded-full blur-2xl opacity-50" />
                <Trophy className="w-20 h-20 text-amber-500 relative" />
              </div>
              <h2 className="text-3xl font-bold mb-2 text-slate-800">挑戰完成！</h2>
              <p className="text-slate-500 mb-8">你已經完成了全部 40 題測驗</p>
              
              <div className="bg-slate-50 rounded-2xl p-8 mb-10 flex flex-col md:flex-row justify-around items-center gap-6">
                <div className="text-center">
                  <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-1">最終得分</p>
                  <p className="text-5xl font-black text-blue-600">{score}</p>
                </div>
                <div className="w-px h-12 bg-slate-200 hidden md:block" />
                <div className="text-center">
                  <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-1">正確率</p>
                  <p className="text-5xl font-black text-slate-700">{Math.round((score / MAX_QUESTIONS) * 100)}%</p>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                className="group relative inline-flex items-center justify-center px-10 py-4 font-bold text-white transition-all duration-200 bg-blue-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
              >
                再次挑戰
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Timer Progress Bar */}
            <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden shadow-inner">
              <motion.div 
                initial={{ width: '100%' }}
                animate={{ width: `${(timeLeft / TIME_PER_QUESTION) * 100}%` }}
                transition={{ duration: 1, ease: 'linear' }}
                className={`h-full ${timeLeft <= 2 ? 'bg-rose-500' : 'bg-blue-500'}`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Map Section */}
            <div className="lg:col-span-2">
              <div className="relative">
                {mapContent}
                
                <AnimatePresence>
                  {feedback && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 20 }}
                      className={`absolute bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-xl flex items-center gap-3 border-2 ${
                        feedback.isCorrect 
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                          : 'bg-rose-50 border-rose-200 text-rose-700'
                      }`}
                    >
                      {feedback.isCorrect ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <XCircle className="w-6 h-6" />
                      )}
                      <span className="font-bold text-lg">
                        {feedback.isCorrect ? '正確！' : `不正確，這是 ${feedback.countryName}`}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Options Section */}
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2 px-2">請選擇正確國家：</h3>
              <div className="grid grid-cols-1 gap-3">
                {options.map((option, idx) => (
                  <motion.button
                    key={option.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleAnswer(option)}
                    disabled={!!feedback}
                    className={`p-5 rounded-2xl text-left font-bold text-lg transition-all border-2 ${
                      feedback 
                        ? option.id === currentCountry?.id
                          ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-200'
                          : feedback.isCorrect === false && option.id === options.find(o => o.id === option.id)?.id // This is just to keep it disabled
                            ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-50'
                            : 'bg-slate-100 border-slate-200 text-slate-400 opacity-50'
                        : 'bg-white border-slate-100 text-slate-700 hover:border-blue-500 hover:text-blue-600 shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{option.chineseName}</span>
                      <span className="text-xs opacity-50 font-mono">{option.name}</span>
                    </div>
                  </motion.button>
                ))}
              </div>

              <button
                onClick={handleStartGame}
                className="mt-4 flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-slate-200 text-slate-500 font-bold hover:bg-slate-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                重新開始
              </button>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-12 text-center text-slate-400 text-sm">
        <p>© 2026 地理學習互動平台 - 讓學習變得更有趣</p>
      </footer>
    </div>
  );
}

// Helper to map ISO A3 to Numeric IDs used in world-atlas
function getNumericId(isoA3: string): string {
  const mapping: Record<string, string> = {
    'AFG': '004', 'ALB': '008', 'DZA': '012', 'ASM': '016', 'AND': '020', 'AGO': '024', 'AIA': '660', 'ATA': '010', 'ATG': '028', 'ARG': '032',
    'ARM': '051', 'ABW': '533', 'AUS': '036', 'AUT': '040', 'AZE': '031', 'BHS': '044', 'BHR': '048', 'BGD': '050', 'BRB': '052', 'BLR': '112',
    'BEL': '056', 'BLZ': '084', 'BEN': '204', 'BMU': '060', 'BTN': '064', 'BOL': '068', 'BIH': '070', 'BWA': '072', 'BVT': '074', 'BRA': '076',
    'IOT': '086', 'BRN': '096', 'BGR': '100', 'BFA': '226', 'BDI': '108', 'KHM': '116', 'CMR': '120', 'CAN': '124', 'CPV': '132', 'CYM': '136',
    'CAF': '140', 'TCD': '148', 'CHL': '152', 'CHN': '156', 'CXR': '162', 'CCK': '166', 'COL': '170', 'COM': '174', 'COG': '178', 'COD': '180',
    'COK': '184', 'CRI': '188', 'CIV': '384', 'HRV': '191', 'CUB': '192', 'CYP': '196', 'CZE': '203', 'DNK': '208', 'DJI': '262', 'DMA': '212',
    'DOM': '214', 'ECU': '218', 'EGY': '818', 'SLV': '222', 'GNQ': '226', 'ERI': '232', 'EST': '233', 'ETH': '231', 'FLK': '238', 'FRO': '234',
    'FJI': '242', 'FIN': '246', 'FRA': '250', 'GUF': '254', 'PYF': '258', 'ATF': '260', 'GAB': '266', 'GMB': '270', 'GEO': '268', 'DEU': '276',
    'GHA': '288', 'GIB': '292', 'GRC': '300', 'GRL': '304', 'GRD': '308', 'GLP': '312', 'GUM': '316', 'GTM': '320', 'GGY': '831', 'GIN': '324',
    'GNB': '624', 'GUY': '328', 'HTI': '332', 'HMD': '334', 'VAT': '336', 'HND': '340', 'HKG': '344', 'HUN': '348', 'ISL': '352', 'IND': '356',
    'IDN': '360', 'IRN': '364', 'IRQ': '368', 'IRL': '372', 'IMN': '833', 'ISR': '376', 'ITA': '380', 'JAM': '388', 'JPN': '392', 'JEY': '832',
    'JOR': '400', 'KAZ': '398', 'KEN': '404', 'KIR': '296', 'PRK': '408', 'KOR': '410', 'KWT': '414', 'KGZ': '417', 'LAO': '418', 'LVA': '428',
    'LBN': '422', 'LSO': '426', 'LBR': '430', 'LBY': '434', 'LIE': '438', 'LTU': '440', 'LUX': '442', 'MAC': '446', 'MKD': '807', 'MDG': '450',
    'MWI': '454', 'MYS': '458', 'MDV': '462', 'MLI': '466', 'MLT': '470', 'MHL': '584', 'MTQ': '474', 'MRT': '478', 'MUS': '480', 'MYT': '175',
    'MEX': '484', 'FSM': '583', 'MDA': '498', 'MCO': '492', 'MNG': '496', 'MNE': '499', 'MSR': '500', 'MAR': '504', 'MOZ': '508', 'MMR': '104',
    'NAM': '516', 'NRU': '520', 'NPL': '524', 'NLD': '528', 'NCL': '540', 'NZL': '554', 'NIC': '558', 'NER': '562', 'NGA': '566', 'NIU': '570',
    'NFK': '574', 'MNP': '580', 'NOR': '578', 'OMN': '512', 'PAK': '586', 'PLW': '585', 'PSE': '275', 'PAN': '591', 'PNG': '598', 'PRY': '600',
    'PER': '604', 'PHL': '608', 'PCN': '612', 'POL': '616', 'PRT': '620', 'PRI': '630', 'QAT': '634', 'REU': '638', 'ROU': '642', 'RUS': '643',
    'RWA': '646', 'BLM': '652', 'SHN': '654', 'KNA': '659', 'LCA': '662', 'MAF': '663', 'SPM': '666', 'VCT': '670', 'WSM': '882', 'SMR': '674',
    'STP': '678', 'SAU': '682', 'SEN': '686', 'SRB': '688', 'SYC': '690', 'SLE': '694', 'SGP': '702', 'SVK': '703', 'SVN': '705', 'SLB': '090',
    'SOM': '706', 'ZAF': '710', 'SGS': '239', 'SSD': '728', 'ESP': '724', 'LKA': '144', 'SDN': '729', 'SUR': '740', 'SJM': '744', 'SWZ': '748',
    'SWE': '752', 'CHE': '756', 'SYR': '760', 'TWN': '158', 'TJK': '762', 'TZA': '834', 'THA': '764', 'TLS': '626', 'TGO': '768', 'TKL': '772',
    'TON': '776', 'TTO': '780', 'TUN': '788', 'TUR': '792', 'TKM': '795', 'TCA': '796', 'TUV': '798', 'UGA': '800', 'UKR': '804', 'ARE': '784',
    'GBR': '826', 'USA': '840', 'UMI': '581', 'URY': '858', 'UZB': '860', 'VUT': '548', 'VEN': '862', 'VNM': '704', 'VGB': '092', 'VIR': '850',
    'WLF': '876', 'ESH': '732', 'YEM': '887', 'ZMB': '894', 'ZWE': '716'
  };
  return mapping[isoA3] || isoA3;
}
