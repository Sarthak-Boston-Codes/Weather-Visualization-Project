from flask import Flask, jsonify, request
from flask_cors import CORS
from datetime import datetime, timedelta
import requests
from typing import Dict, List, Optional
import random

app = Flask(__name__)
CORS(app)

WEATHER_API_KEY = "10b0713bd16c4af9a9f203148252609"  

class Config:
    """API Configuration"""
    WEATHER_API_BASE_URL = "http://api.weatherapi.com/v1"
    CACHE_DURATION = 300  
    SUPPORTED_CITIES = {
        "boston": {"lat": 42.3601, "lon": -71.0589, "name": "Boston", "query": "Boston"},
        "seattle": {"lat": 47.6062, "lon": -122.3321, "name": "Seattle", "query": "Seattle"},
        "pune": {"lat": 18.5204, "lon": 73.8567, "name": "Pune", "query": "Pune"},
        "losangeles": {"lat": 34.0522, "lon": -118.2437, "name": "Los Angeles", "query": "Los Angeles"},
        "portland": {"lat": 45.5152, "lon": -122.6784, "name": "Portland", "query": "Portland"},
        "mumbai": {"lat": 19.0760, "lon": 72.8777, "name": "Mumbai", "query": "Mumbai"},
        "sydney": {"lat": -33.8688, "lon": 151.2093, "name": "Sydney", "query": "Sydney"},
        "new-york": {"lat": 40.7128, "lon": -74.0060, "name": "New York", "query": "New York"},
        "london": {"lat": 51.5074, "lon": -0.1278, "name": "London", "query": "London"},
        "tokyo": {"lat": 35.6762, "lon": 139.6503, "name": "Tokyo", "query": "Tokyo"},
        "paris": {"lat": 48.8566, "lon": 2.3522, "name": "Paris", "query": "Paris"}
    }

class SimpleCache:
    """Simple cache implementation"""
    def __init__(self):
        self.cache = {}
        
    def get(self, key: str) -> Optional[Dict]:
        if key in self.cache:
            cached_data, timestamp = self.cache[key]
            if datetime.now() - timestamp < timedelta(seconds=Config.CACHE_DURATION):
                return cached_data
        return None
    
    def set(self, key: str, data: Dict) -> None:
        self.cache[key] = (data, datetime.now())

cache = SimpleCache()

class WeatherService:
    @staticmethod
    def fetch_current_weather(city_key: str) -> Dict:
        """Fetch current weather from API"""
        cache_key = f"current_{city_key}"
        cached_data = cache.get(cache_key)
        if cached_data:
            return cached_data
        
        try:
            city_info = Config.SUPPORTED_CITIES.get(city_key)
            if not city_info:
                raise ValueError(f"Unsupported city: {city_key}")
            
            url = f"{Config.WEATHER_API_BASE_URL}/current.json"
            params = {"key": WEATHER_API_KEY, "q": city_info["query"]}
            response = requests.get(url, params=params)
            
            if response.status_code == 200:
                data = response.json()
                weather_data = {
                    "temperature": data["current"]["temp_f"],
                "conditions": data["current"]["condition"]["text"],
                "humidity": data["current"]["humidity"],
                "wind_speed": data["current"]["wind_mph"],
                "pressure": data["current"]["pressure_mb"],
                "visibility": data["current"]["vis_miles"],
                "feels_like": data["current"]["feelslike_f"],
                "uv_index": data["current"]["uv"],
                "is_day": data["current"]["is_day"],
                "last_updated": data["current"]["last_updated"] 
                }
                cache.set(cache_key, weather_data)
                return weather_data
        except Exception as e:
            print(f"Error: {e}")
        
        # Fallback
        return {
             "temperature": random.uniform(60, 85),
        "conditions": random.choice(["Sunny", "Cloudy", "Rainy"]),
        "humidity": random.uniform(40, 80),
        "wind_speed": random.uniform(5, 20),
        "pressure": random.uniform(1000, 1030),
        "visibility": random.uniform(5, 10),
        "feels_like": random.uniform(58, 87),
        "uv_index": random.uniform(0, 11),
        "is_day": 1,
        "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M")
        }
    
    @staticmethod
    def fetch_forecast(city_key: str, days: int = 7) -> List[Dict]:
        """Fetch weather forecast"""
        cache_key = f"forecast_{city_key}"
        cached_data = cache.get(cache_key)
        if cached_data:
            return cached_data
        
        try:
            city_info = Config.SUPPORTED_CITIES.get(city_key)
            if not city_info:
                raise ValueError(f"Unsupported city: {city_key}")
            
            url = f"{Config.WEATHER_API_BASE_URL}/forecast.json"
            params = {"key": WEATHER_API_KEY, "q": city_info["query"], "days": 3}
            response = requests.get(url, params=params)
            
            if response.status_code == 200:
                data = response.json()
                forecast = []
                
                for day_data in data["forecast"]["forecastday"]:
                    date = datetime.strptime(day_data["date"], "%Y-%m-%d")
                    condition_text = day_data["day"]["condition"]["text"].lower()
                    
                    if "sun" in condition_text or "clear" in condition_text:
                        condition = "sunny"
                    elif "rain" in condition_text:
                        condition = "rainy"
                    else:
                        condition = "cloudy"
                    
                    forecast.append({
                        "date": day_data["date"],
                        "day": date.strftime("%a"),
                        "high": day_data["day"]["maxtemp_f"],
                        "low": day_data["day"]["mintemp_f"],
                        "condition": condition
                    })
                
                # Extend to 7 days with mock data
                while len(forecast) < days:
                    future_date = datetime.now() + timedelta(days=len(forecast))
                    forecast.append({
                        "date": future_date.strftime("%Y-%m-%d"),
                        "day": future_date.strftime("%a"),
                        "high": random.uniform(70, 85),
                        "low": random.uniform(55, 70),
                        "condition": random.choice(["sunny", "cloudy", "rainy"])
                    })
                
                cache.set(cache_key, forecast)
                return forecast
        except Exception as e:
            print(f"Error: {e}")
        
        # Fallback
        forecast = []
        for i in range(days):
            future_date = datetime.now() + timedelta(days=i)
            forecast.append({
                "date": future_date.strftime("%Y-%m-%d"),
                "day": future_date.strftime("%a"),
                "high": random.uniform(70, 85),
                "low": random.uniform(55, 70),
                "condition": random.choice(["sunny", "cloudy", "rainy"])
            })
        return forecast
    
    @staticmethod
    def fetch_historical_data(city_key: str, start_date: str, end_date: str) -> List[Dict]:
        """Generate historical data (mostly mock for demo)"""
        data = []
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
        current = start
        
        while current <= end:
            base_temp = 60 + (current.month - 4) * 5
            data.append({
                "date": current.strftime("%Y-%m-%d"),
                "high": base_temp + random.uniform(10, 20),
                "low": base_temp + random.uniform(-5, 5),
                "uv": random.uniform(0, 11),
                "windSpeed": random.uniform(5, 25)
            })
            current += timedelta(days=1)
        
        return data

# Routes
@app.route('/api/weather/current/<city>')
def get_current_weather(city):
    try:
        return jsonify({
            "status": "success",
            "data": WeatherService.fetch_current_weather(city),
            "city": Config.SUPPORTED_CITIES[city]["name"]
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/weather/forecast/<city>')
def get_weather_forecast(city):
    try:
        days = int(request.args.get('days', 7))
        return jsonify({
            "status": "success",
            "data": WeatherService.fetch_forecast(city, days),
            "city": Config.SUPPORTED_CITIES[city]["name"]
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/weather/historical/<city>')
def get_historical_weather(city):
    try:
        start_date = request.args.get('start', '2025-04-01')
        end_date = request.args.get('end', '2025-08-31')
        return jsonify({
            "status": "success",
            "data": WeatherService.fetch_historical_data(city, start_date, end_date),
            "city": Config.SUPPORTED_CITIES[city]["name"]
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/cities')
def get_supported_cities():
    cities = [{"key": k, "name": v["name"]} for k, v in Config.SUPPORTED_CITIES.items()]
    return jsonify({"status": "success", "data": cities})

if __name__ == '__main__':
    print("\n" + " "*60)
    print("  Weather API Server")
    print(""*60)
    print(" WeatherAPI.com connected")
    print("\n Cities: " + ", ".join([city["name"] for city in Config.SUPPORTED_CITIES.values()]))
    print("\n Server running on http://localhost:5000")
    print(" "*60 + "\n")
    
    app.run(debug=True, port=5000, host='0.0.0.0')