import React, { useState, useEffect, useCallback } from 'react';
import * as d3 from 'd3';

const WeatherDashboard = () => {
  const [selectedCity, setSelectedCity] = useState('new-york');
  const [loading, setLoading] = useState(false);
  const [weatherData, setWeatherData] = useState({
    current: {},
    forecast: [],
    historical: []
  });

  const cities = [
    { value: 'boston' , label: 'Boston'},
    { value: 'portland' , label: 'Portland'},
    { value: 'pune', label: 'Pune' },
    { value: 'losangeles', label: 'Los Angeles' },
    { value: 'seattle', label:'Seattle'},
    { value: 'mumbai', label: 'Mumbai' },
    { value: 'sydney', label: 'Sydney' },
    { value: 'new-york', label: 'New York' },
    { value: 'london', label: 'London' },
    { value: 'tokyo', label: 'Tokyo' },
    { value: 'paris', label: 'Paris' }
  ];

  const fetchWeatherData = useCallback(async (city) => {
    setLoading(true);
    try {
      const baseURL = 'http://localhost:5000/api';
      
      const [currentRes, forecastRes, historicalRes] = await Promise.all([
        fetch(`${baseURL}/weather/current/${city}`),
        fetch(`${baseURL}/weather/forecast/${city}?days=7`),
        fetch(`${baseURL}/weather/historical/${city}?start=2025-04-01&end=2025-08-31`)
      ]);

      const currentData = await currentRes.json();
      const forecastData = await forecastRes.json();
      const historicalData = await historicalRes.json();

      setWeatherData({
        current: currentData.data || {},
        forecast: forecastData.data || [],
        historical: historicalData.data || []
      });
    } catch (error) {
      console.error('API Error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeatherData(selectedCity);
  }, [selectedCity, fetchWeatherData]);

  // Background conditions funtion
  const getWeatherBackground = () => {
    const condition = weatherData.current?.conditions?.toLowerCase() || '';
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour > 19;

    if (condition.includes('rain') || condition.includes('drizzle')) {
      return 'weather-rainy';
    } else if (condition.includes('mist') || condition.includes('fog')) {
      return 'weather-mist';
    } else if (condition.includes('cloud') || condition.includes('overcast')) {
      return 'weather-cloudy';
    } else if (condition.includes('partly')) {
      return 'weather-partly-cloudy';
    } else if (condition.includes('clear') || condition.includes('sunny')) {
      return isNight ? 'weather-clear-night' : 'weather-clear-day';
    }
    
    return isNight ? 'weather-clear-night' : 'weather-clear-day';
  };

  const shouldShowRain = () => {
    const condition = weatherData.current?.conditions?.toLowerCase() || '';
    return condition.includes('rain') || condition.includes('drizzle');
  };

  const shouldShowClouds = () => {
    const condition = weatherData.current?.conditions?.toLowerCase() || '';
    return condition.includes('cloud') || condition.includes('partly');
  };

  // Temperature Chart Component (UV and Wind)
  const TemperatureChart = ({ data }) => {
    useEffect(() => {
      if (!data || data.length === 0) return;

      const container = d3.select('#temp-chart');
      container.selectAll('*').remove();
      
      const margin = { top: 20, right: 80, bottom: 40, left: 50 };
      const width = container.node().getBoundingClientRect().width - margin.left - margin.right;
      const height = 300 - margin.top - margin.bottom;
      
      const svg = container.append('svg')
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom);
      
      const g = svg.append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);
      
      const parseData = data.map(d => ({
        ...d,
        date: new Date(d.date),
        uv: d.uv || Math.random() * 11,
        windSpeed: d.windSpeed || Math.random() * 20 + 5
      }));
      
      const xScale = d3.scaleTime()
        .domain(d3.extent(parseData, d => d.date))
        .range([0, width]);
      
      const yScale = d3.scaleLinear()
        .domain([0, d3.max(parseData, d => Math.max(d.high, d.low) + 10)])
        .range([height, 0]);
      
      const uvScale = d3.scaleLinear()
        .domain([0, 11])
        .range([height, 0]);
      
      const windScale = d3.scaleLinear()
        .domain([0, 30])
        .range([height, 0]);
      
      const area = d3.area()
        .x(d => xScale(d.date))
        .y0(d => yScale(d.low))
        .y1(d => yScale(d.high))
        .curve(d3.curveMonotoneX);
      
      const gradient = svg.append('defs')
        .append('linearGradient')
        .attr('id', 'temp-gradient')
        .attr('x1', '0%').attr('y1', '0%')
        .attr('x2', '0%').attr('y2', '100%');
      
      gradient.append('stop')
        .attr('offset', '0%')
        .attr('style', 'stop-color:#f72585;stop-opacity:0.3');
      
      gradient.append('stop')
        .attr('offset', '100%')
        .attr('style', 'stop-color:#4361ee;stop-opacity:0.3');
      
      g.append('path')
        .datum(parseData)
        .attr('fill', 'url(#temp-gradient)')
        .attr('d', area);
      
      const highLine = d3.line()
        .x(d => xScale(d.date))
        .y(d => yScale(d.high))
        .curve(d3.curveMonotoneX);
      
      g.append('path')
        .datum(parseData)
        .attr('fill', 'none')
        .attr('stroke', '#f72585')
        .attr('stroke-width', 2)
        .attr('d', highLine);
      
      const lowLine = d3.line()
        .x(d => xScale(d.date))
        .y(d => yScale(d.low))
        .curve(d3.curveMonotoneX);
      
      g.append('path')
        .datum(parseData)
        .attr('fill', 'none')
        .attr('stroke', '#4361ee')
        .attr('stroke-width', 2)
        .attr('d', lowLine);
      
      const uvLine = d3.line()
        .x(d => xScale(d.date))
        .y(d => uvScale(d.uv))
        .curve(d3.curveMonotoneX);
      
      g.append('path')
        .datum(parseData)
        .attr('fill', 'none')
        .attr('stroke', '#fbbf24')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '5,5')
        .attr('d', uvLine);
      
      const windLine = d3.line()
        .x(d => xScale(d.date))
        .y(d => windScale(d.windSpeed))
        .curve(d3.curveMonotoneX);
      
      g.append('path')
        .datum(parseData)
        .attr('fill', 'none')
        .attr('stroke', '#10b981')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '3,3')
        .attr('d', windLine);
      
      g.append('g')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(xScale).tickFormat(d3.timeFormat('%b')));
      
      g.append('g')
        .call(d3.axisLeft(yScale));
      
      g.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('y', 0 - margin.left)
        .attr('x', 0 - (height / 2))
        .attr('dy', '1em')
        .style('text-anchor', 'middle')
        .style('font-size', '12px')
        .style('fill', '#636e72')
        .text('Temperature (°F)');
      
      const legend = g.append('g')
        .attr('transform', `translate(${width - 100}, 5)`);
      
      const legendItems = [
        { label: 'High Temp', color: '#f72585' },
        { label: 'Low Temp', color: '#4361ee' },
        { label: 'UV Index', color: '#fbbf24', dashed: true },
        { label: 'Wind Speed', color: '#10b981', dashed: true }
      ];
      
      legendItems.forEach((item, i) => {
        const legendRow = legend.append('g')
          .attr('transform', `translate(0, ${i * 18})`);
        
        legendRow.append('line')
          .attr('x1', 0)
          .attr('x2', 20)
          .attr('y1', 0)
          .attr('y2', 0)
          .attr('stroke', item.color)
          .attr('stroke-width', 2)
          .attr('stroke-dasharray', item.dashed ? '3,3' : null);
        
        legendRow.append('text')
          .attr('x', 25)
          .attr('y', 0)
          .attr('dy', '0.32em')
          .style('font-size', '11px')
          .style('fill', '#636e72')
          .text(item.label);
      });
        
    }, [data]);

    return <div id="temp-chart" className="w-full"></div>;
  };

  const WeatherIcon = ({ condition }) => {
    const icons = {
      sunny: <path d="M12 2v2m0 16v2M4.22 4.22l1.42 1.42m11.31 11.31l1.42 1.42M2 12h2m16 0h2"/>,
      cloudy: <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>,
      rainy: (
        <>
          <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
          <path d="M8 19v2m4-2v2m4-2v2"/>
        </>
      )
    };
    
    return (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {icons[condition] || icons.sunny}
      </svg>
    );
  };

  return (
    <div className="min-h-screen relative">
      {/* Dynamic Weather Background */}
      <div className={`weather-bg ${getWeatherBackground()}`}>
        {shouldShowClouds() && <div className="clouds-overlay" />}
        {shouldShowRain() && <div className="rain-overlay" />}
      </div>

      <div className="relative z-10 p-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="glass-card rounded-lg p-4 mb-6 flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <svg className="w-10 h-10 animate-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5"/>
                <path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m11.31 11.31l1.42 1.42M1 12h2m16 0h2"/>
              </svg>
              Weather Analytics
            </h1>
            <span className="text-gray-700">April 2025 - August 2025</span>
          </header>

          {/* City Selector & Current Weather */}
          <div className="glass-card rounded-xl p-6 mb-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">Select City:</label>
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="px-4 py-2 bg-white/50 border-2 border-gray-200 rounded-lg focus:border-blue-500 outline-none transition-colors backdrop-blur"
                >
                  {cities.map(city => (
                    <option key={city.value} value={city.value}>
                      {city.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="text-center">
                <div className="text-6xl font-bold text-gray-800">
                  {Math.round(weatherData.current?.temperature || 0)}°F
                </div>
                <div className="text-xl text-gray-700">
                  {weatherData.current?.conditions || 'Loading...'}
                </div>
              </div>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="glass-card rounded-xl p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-600 border-t-transparent mx-auto"></div>
              <p className="mt-4 text-gray-700">Loading weather data...</p>
            </div>
          )}

          {/* Temperature Trends Chart */}
          {!loading && weatherData.historical && weatherData.historical.length > 0 && (
            <div className="glass-card rounded-xl p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">Temperature Trends</h2>
              <TemperatureChart data={weatherData.historical} />
            </div>
          )}

          {/* Live Stats */}
          {!loading && weatherData.current && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Feels Like', value: `${Math.round(weatherData.current.feels_like || 0)}°F` },
                { label: 'Humidity', value: `${weatherData.current.humidity || 0}%` },
                { label: 'Wind Speed', value: `${Math.round(weatherData.current.wind_speed || 0)} mph` },
                { label: 'UV Index', value: weatherData.current.uv_index || 0 }
              ].map(stat => (
                <div key={stat.label} className="glass-card rounded-xl p-6">
                  <div className="text-sm text-gray-600 mb-1">{stat.label}</div>
                  <div className="text-3xl font-bold text-gray-800">{stat.value}</div>
                  <div className="text-xs text-green-600 mt-1">(LIVE)</div>
                </div>
              ))}
            </div>
          )}

          {/* 7-Day Forecast */}
          {!loading && weatherData.forecast.length > 0 && (
            <div className="glass-card rounded-xl p-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">7-Day Forecast</h2>
              <div className="grid grid-cols-3 md:grid-cols-7 gap-4">
                {weatherData.forecast.map((day, i) => (
                  <div key={i} className="text-center p-3 rounded-lg hover:bg-white/20 transition-colors">
                    <div className="font-medium text-gray-700">{day.day}</div>
                    <div className="my-3 flex justify-center text-gray-700">
                      <WeatherIcon condition={day.condition} />
                    </div>
                    <div className="text-lg font-bold text-gray-800">{Math.round(day.high)}°</div>
                    <div className="text-sm text-gray-600">{Math.round(day.low)}°</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <footer className="text-center text-white/80 text-sm mt-6">
            Data source: {weatherData.current?.temperature ? 'WeatherAPI.com (Live)' : 'Connecting...'}
            <br></br>
            Developed by Sarthak Sargar &copy; Weather Visualization/ Analytics
          </footer>
        </div>
      </div>
    </div>
  );
};

export default WeatherDashboard;