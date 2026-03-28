from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2

app = Flask(__name__)
CORS(app)

# DB connection
conn = psycopg2.connect(
    dbname="eco_db",
    user="postgres",
    password="gunwant",
    host="localhost",
    port="5432"
)
cur = conn.cursor()


@app.route('/')
def home():
    return "Backend Running 🚀"


@app.route('/route', methods=['POST'])
def get_routes():
    data = request.json

    source = data['source'].lower().strip()
    destination = data['destination'].lower().strip()

    # Save to DB
    cur.execute(
        "INSERT INTO searches (source, destination) VALUES (%s, %s)",
        (source, destination)
    )
    conn.commit()

    distance_map = {
        ("nagpur", "pune"): 720,
        ("pune", "nagpur"): 720,
        ("mumbai", "pune"): 150,
        ("pune", "mumbai"): 150,
        ("delhi", "jaipur"): 280,
        ("jaipur", "delhi"): 280,
        ("nagpur", "mumbai"): 830,
        ("mumbai", "nagpur"): 830
    }

    key = (source, destination)

    if key in distance_map:
        distance = distance_map[key]
    else:
        distance = (len(source) * 60) + (len(destination) * 40)

    routes = [
        {"mode": "Car 🚗", "time": round(distance / 60), "carbon": round(distance * 120)},
        {"mode": "Bus 🚌", "time": round(distance / 50), "carbon": round(distance * 60)},
        {"mode": "Bike 🚴", "time": round(distance / 25), "carbon": round(distance * 10)}
    ]

    # ✅ ALL prints INSIDE function
    print("SOURCE:", source)
    print("DEST:", destination)
    print("DISTANCE:", distance)
    print("ROUTES:", routes)

    return jsonify({
        "routes": routes,
        "distance": distance
    })


if __name__ == '__main__':
    app.run(debug=True)