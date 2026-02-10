import { useState, useEffect } from 'react';
import axios from 'axios';
import { WiDaySunny, WiCloudy, WiRain, WiSnow, WiThunderstorm, WiShowers, WiFog } from 'react-icons/wi'; // 아이콘 가져오기
import { FaSearch, FaLocationArrow, FaHeadSideMask } from 'react-icons/fa'; // 돋보기, 위치 아이콘 추가
import './App.css';

// 1. 기상청에서 보내주는 데이터 모양 정의 (필요한 것만 골라냄)
interface WeatherData {
  name: string; // 도시 이름 (예: Seoul)
  main: {
    temp: number; // 현재 온도
    feels_like: number; // ✨ 체감온도 추가
    humidity: number;   // ✨ 습도 추가
  };
  wind: {
    speed: number;      // ✨ 풍속 추가
  };
  weather: {
    main: string;
    description: string; // 날씨 설명 (예: 맑음, 비)
    icon: string; // 날씨 아이콘 코드
  }[];
}

function App() {
  // 2. 상태 관리 (날씨 데이터, 로딩 중인지, 에러 났는지)
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aqi, setAqi] = useState<number>(0); // ✨ 대기질 지수 (1~5) 상태 추가
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cityInput, setCityInput] = useState(''); // 검색어 입력 상태

  // 🔑 여기에 아까 받은 API 키를 넣으세요! (따옴표 안에)
  const API_KEY = 'c3d9888d5ac2e415e8d886afc22efc94';

  useEffect(() => {
    getCurrentLocationWeather();
  }, []);

  const getCurrentLocationWeather = () => {
    setLoading(true);
    setError('');       // 1. 기존 에러 초기화
    setCityInput('');   // 2. 검색창 초기화 (GPS 모드니까)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        try {
          // 1. 좌표 -> 한글 주소 변환 API 호출 (Reverse Geocoding)
          const reverseGeoResponse = await axios.get(
            `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`
          );
          
          // 2. 한글 이름 추출 (없으면 기본 이름 사용)
          let koreanName = '';
          if (reverseGeoResponse.data.length > 0) {
             koreanName = reverseGeoResponse.data[0].local_names?.ko || reverseGeoResponse.data[0].name;
          }

          // 3. 날씨 조회 (찾은 한글 이름 전달)
          getWeatherByLocation(lat, lon, koreanName);

        } catch (e) {
          // 주소 변환 실패해도 날씨는 보여주기 (이름은 영어로 나올 수 있음)
          getWeatherByLocation(lat, lon);
        }
      },
      () => {
        setError('위치 정보를 허용해주세요! 📍');
        setLoading(false);
      }
    );
  };

  // 2. 위도/경도로 날씨 가져오기 (GPS용)
  const getWeatherByLocation = async (lat: number, lon: number, nameOverride?: string) => {
    try {
      // 1) 날씨 데이터 호출
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=kr`
      );

      // 2. ✨ 미세먼지 데이터 호출 (Air Pollution API)
      const airRes = await axios.get(
        `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`
      );

      const data = response.data;
      // nameOverride가 있으면(검색 시) 그걸 쓰고, 없으면(GPS 시) API가 준 이름 사용
      if (nameOverride) {
        data.name = nameOverride;
      }

      setWeather(response.data);
      setAqi(airRes.data.list[0].main.aqi); // AQI 값 저장 (1:좋음 ~ 5:매우나쁨)

      setLoading(false);
      setCityInput(''); // 검색창 비우기
      setError('');
    } catch (e) {
      setError('날씨 정보를 가져오는데 실패했어요 😭');
      setLoading(false);
    }
  };

  // 3. 도시 이름으로 날씨 가져오기 (검색용)
  const getWeatherByCity = async (e: React.FormEvent) => {
    e.preventDefault(); // 새로고침 방지
    if (!cityInput) return;

    setLoading(true);
    setError(''); // 3. 검색 시작 시 기존 에러 초기화 (가장 중요!)
    try {
      // 1단계: 지명 검색 API (Geocoding) 호출
      const geoResponse = await axios.get(
        `https://api.openweathermap.org/geo/1.0/direct?q=${cityInput}&limit=1&appid=${API_KEY}`
      );

      // 검색 결과가 없는 경우
      if (geoResponse.data.length === 0) {
        throw new Error('City not found');
      }

      // 2단계: 위도, 경도, 그리고 한글 이름 추출
      const { lat, lon, local_names } = geoResponse.data[0];
      
      // API가 한글 이름을 가지고 있으면 그걸 쓰고, 없으면 사용자가 입력한 검색어를 그대로 씀
      const koreanName = local_names?.ko || cityInput;

      // 3단계: 찾은 좌표로 날씨 가져오기 (이름도 함께 전달)
      await getWeatherByLocation(lat, lon, koreanName);
      // 검색 성공 시 입력창은 유지할지 비울지 선택 (여기선 유지하거나 비우거나 자유)
      setCityInput('');
      
      setCityInput(''); // 입력창 비우기
    } catch (e) {
      console.error(e); // 에러 확인용 로그
      setError(`'${cityInput}'을(를) 찾을 수 없어요 😅`);
      setLoading(false);
    }
  };

  // 👗 4. 온도별 옷차림 추천 함수 (핵심 로직!)
  const selectOutfit = (temp: number) => {
    if (temp >= 28) return "민소매, 반바지, 린넨 옷 🎽";
    if (temp >= 23) return "반팔, 얇은 셔츠, 반바지, 면바지 👕";
    if (temp >= 20) return "얇은 가디건, 긴팔티, 면바지, 청바지 👖";
    if (temp >= 17) return "얇은 니트, 가디건, 맨투맨, 후드, 긴바지 🧥";
    if (temp >= 12) return "자켓, 가디건, 청자켓, 니트, 스타킹 🧥";
    if (temp >= 9) return "트렌치 코트, 야상, 점퍼, 스타킹, 기모바지 🧥";
    if (temp >= 5) return "울 코트, 히트텍, 가죽 옷, 기모 🧤";
    return "패딩, 두꺼운 코트, 목도리, 기모제품 🧣"; // 4도 이하
  };

  // 🌤 2. 날씨 상태에 따른 아이콘 선택 함수
  const getWeatherIcon = (weatherMain: string) => {
    switch (weatherMain) {
      case 'Clear': return <WiDaySunny size={100} color="#ffeb3b" />;
      case 'Clouds': return <WiCloudy size={100} color="#ecf0f1" />;
      case 'Rain': return <WiRain size={100} color="#74b9ff" />;
      case 'Snow': return <WiSnow size={100} color="#dfe6e9" />;
      case 'Thunderstorm': return <WiThunderstorm size={100} color="#636e72" />;
      case 'Drizzle': return <WiShowers size={100} color="#81ecec" />;
      case 'Mist': 
      case 'Smoke':
      case 'Haze':
      case 'Dust':
      case 'Fog': return <WiFog size={100} color="#b2bec3" />;
      default: return <WiDaySunny size={100} />;
    }
  };

  // 🎨 ✨ [NEW] 날씨별 배경색 결정 함수
  const getWeatherBackground = (weatherMain: string) => {
    switch (weatherMain) {
      case 'Clear': 
        return 'linear-gradient(to bottom, #56CCF2, #2F80ED)'; // 맑음: 밝은 하늘색
      case 'Clouds': 
        return 'linear-gradient(to bottom, #606c88, #3f4c6b)'; // 흐림: 회색빛 남색
      case 'Rain': 
      case 'Drizzle':
      case 'Thunderstorm':
        return 'linear-gradient(to bottom, #203a43, #2c5364)'; // 비/천둥: 어두운 청록색
      case 'Snow': 
        return 'linear-gradient(to bottom, #83a4d4, #b6fbff)'; // 눈: 차가운 아이스 블루
      case 'Mist':
      case 'Fog':
      case 'Haze':
        return 'linear-gradient(to bottom, #3E5151, #DECBA4)'; // 안개: 몽환적인 회색
      default: 
        return 'linear-gradient(180deg, #89f7fe 0%, #66a6ff 100%)'; // 기본
    }
  };

  // ✨ 미세먼지 등급별 텍스트 및 색상 반환 함수
  const getDustInfo = (aqi: number) => {
    switch (aqi) {
      case 1: return { text: '좋음', color: '#00b894', icon: '😊' }; // 민트색
      case 2: return { text: '보통', color: '#fdcb6e', icon: '😐' }; // 노란색
      case 3: return { text: '주의', color: '#e17055', icon: '😷' }; // 주황색
      case 4: return { text: '나쁨', color: '#d63031', icon: '😷' }; // 빨간색
      case 5: return { text: '매우 나쁨', color: '#2d3436', icon: '☠️' }; // 검은색
      default: return { text: '정보 없음', color: '#b2bec3', icon: '-' };
    }
  };

  const dustInfo = getDustInfo(aqi);

  return (
    <div 
      className="weather-container"
      // ✨ 스타일 속성으로 배경색 동적 적용
      style={{ 
        background: weather ? getWeatherBackground(weather.weather[0].main) : 'linear-gradient(180deg, #89f7fe 0%, #66a6ff 100%)' 
      }}
    >
      {/* 검색창 영역 */}
      <form className="search-box" onSubmit={getWeatherByCity}>
        <input 
          type="text" 
          placeholder="도시 이름 (예: 서울, 도쿄, 뉴욕)" 
          value={cityInput}
          onChange={(e) => setCityInput(e.target.value)}
        />
        <button type="submit"><FaSearch /></button>
        <button type="button" onClick={getCurrentLocationWeather} title="내 위치로"><FaLocationArrow /></button>
      </form>

      {loading ? (
        <div className="loading">⏳ 날씨를 찾고 있어요...</div>
      ) : error ? (
        <div className="error">{error}</div>
      ) : weather ? (
        <div className="weather-box">
          {/* 도시 이름 (검색한 한글 그대로 표시) */}
          <h2 className="city-name">📍 {weather.name}</h2>
          
          <div className="icon-box">
            {getWeatherIcon(weather.weather[0].main)}
          </div>
          
          <h1 className="temp">{Math.round(weather.main.temp)}°C</h1>
          <p className="desc">{weather.weather[0].description}</p>
          
          <div className="divider"></div>
          
          {/* ✨ [NEW] 디테일 정보 그리드 추가 */}
        <div className="detail-grid">
            <div className="detail-item">
                <span className="label">체감온도</span>
                <span className="value">{Math.round(weather.main.feels_like)}°C</span>
            </div>
            <div className="detail-item">
                <span className="label">습도</span>
                <span className="value">{weather.main.humidity}%</span>
            </div>
            <div className="detail-item">
                <span className="label">풍속</span>
                <span className="value">{weather.wind.speed}m/s</span>
            </div>
            <div className="detail-item">
                  <span className="label">미세먼지</span>
                  <span className="value" style={{ color: dustInfo.color }}>
                    {dustInfo.text} {dustInfo.icon}
                  </span>
              </div>
        </div>

        <div className="divider"></div> {/* 구분선 하나 더 추가 */}
        
        <div className="outfit-box">
            <h3>추천 옷차림</h3>
            <p>{selectOutfit(weather.main.temp)}</p>
            {/* ✨ 미세먼지 나쁨(3단계 이상)일 때 마스크 경고 표시 */}
            {aqi >= 3 && (
              <div className="mask-alert">
                <FaHeadSideMask /> 마스크를 꼭 챙기세요!
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;