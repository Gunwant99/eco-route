from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2
from psycopg2 import pool

app = Flask(__name__)
CORS(app)

# Connection pool — fixes the DB crash issue
db_pool = psycopg2.pool.SimpleConnectionPool(
    1, 10,
    dbname="eco_db",
    user="postgres",
    password="gunwant",
    host="localhost",
    port="5432"
)

SPEEDS  = {"Car": 60, "Bus": 45, "Train": 90, "E-Scooter": 25, "Bike": 15}
CARBON  = {"Car": 120, "Bus": 60, "Train": 14, "E-Scooter": 35, "Bike": 0}
EMOJI   = {"Car": "🚗", "Bus": "🚌", "Train": "🚆", "E-Scooter": "🛴", "Bike": "🚴"}

DISTANCE_MAP = {
    ("nagpur", "pune"): 720,       ("pune", "nagpur"): 720,
    ("mumbai", "pune"): 150,       ("pune", "mumbai"): 150,
    ("delhi", "jaipur"): 280,      ("jaipur", "delhi"): 280,
    ("nagpur", "mumbai"): 830,     ("mumbai", "nagpur"): 830,
    ("delhi", "agra"): 210,        ("agra", "delhi"): 210,
    ("chennai", "bangalore"): 350, ("bangalore", "chennai"): 350,
    ("hyderabad", "bangalore"): 570, ("bangalore", "hyderabad"): 570,
}

def fmt_time(mins):
    if mins < 60: return f"{mins} min"
    h, m = divmod(mins, 60)
    return f"{h}h {m}m" if m else f"{h}h"

def co2_equiv(grams):
    kg = grams / 1000
    return {
        "trees_days": round(kg / 0.022, 1),
        "phone_charges": round(kg / 0.005),
        "km_car": round(kg / 0.12)
    }

def build_route(mode, distance):
    time_min = round((distance / SPEEDS[mode]) * 60)
    carbon   = round(distance * CARBON[mode])
    return {
        "mode":        f"{EMOJI[mode]} {mode}",
        "mode_key":    mode,
        "time":        time_min,
        "time_display": fmt_time(time_min),
        "carbon":      carbon,
        "carbon_equiv": co2_equiv(carbon),
    }

def get_modes(distance):
    if distance <= 3:
        return ["Bike", "E-Scooter"]
    elif distance <= 15:
        return ["Bike", "E-Scooter", "Bus", "Car"]
    else:
        return ["Train", "Bus", "Car"]   # No walk combo

@app.route('/')
def home():
    return "Backend Running 🚀"

@app.route('/route', methods=['POST'])
def route_handler():
    data        = request.json
    source      = data['source'].lower().strip()
    destination = data['destination'].lower().strip()
    distance    = DISTANCE_MAP.get((source, destination), 100)

    # DB — get & return connection safely
    conn = db_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO searches (source, destination) VALUES (%s, %s)",
            (source, destination)
        )
        conn.commit()
        cur.close()
    except Exception as e:
        conn.rollback()
        print("DB error:", e)
    finally:
        db_pool.putconn(conn)

    routes = [build_route(m, distance) for m in get_modes(distance)]
    routes.sort(key=lambda r: r["carbon"])

    best  = routes[0]["carbon"]
    worst = routes[-1]["carbon"]

    return jsonify({
        "routes":      routes,
        "distance":    distance,
        "source":      source.title(),
        "destination": destination.title(),
        "carbon_saved":       worst - best,
        "carbon_saved_equiv": co2_equiv(worst - best),
    })


@app.route('/stats', methods=['GET'])
def get_stats():
    conn = db_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM searches;")
        total_searches = cur.fetchone()[0]

        cur.execute("""
            SELECT source, destination, COUNT(*) as count
            FROM searches
            GROUP BY source, destination
            ORDER BY count DESC
            LIMIT 5;
        """)
        popular = [
            {"source": r[0].title(), "destination": r[1].title(), "count": r[2]}
            for r in cur.fetchall()
        ]

        cur.execute("""
            SELECT source, destination
            FROM searches
            ORDER BY id DESC
            LIMIT 6;
        """)
        recent = [
            {"source": r[0].title(), "destination": r[1].title()}
            for r in cur.fetchall()
        ]
        cur.close()
    except Exception as e:
        print("Stats DB error:", e)
        total_searches, popular, recent = 0, [], []
    finally:
        db_pool.putconn(conn)

    # Estimate CO2 saved: assume avg 150km, train vs car saves ~15.9kg
    estimated_co2_saved_kg = round(total_searches * 15.9)

    return jsonify({
        "total_searches":       total_searches,
        "estimated_co2_saved":  estimated_co2_saved_kg,
        "popular_routes":       popular,
        "recent_searches":      recent,
    })


if __name__ == '__main__':
    app.run(debug=True)