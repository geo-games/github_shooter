const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

let players = {}; // playerID -> ws
let rooms = {};   // roomID -> { players:[], host:playerID, maxPlayers:6 }
let nextPlayer = 1;

console.log("Szerver fut a porton", PORT);

wss.on("connection", (ws) => {
    const playerID = "Player" + nextPlayer++;
    players[playerID] = ws;
    console.log(`${playerID} csatlakozott`);

    // Lobby info küldése
    sendLobby();

    ws.on("message", (msg) => {
        const data = JSON.parse(msg);

        if(data.action === "create_room") {
            const roomID = "room" + Math.floor(Math.random()*10000);
            rooms[roomID] = { players:[playerID], host: playerID, maxPlayers: 6 };
            sendLobby();
        }

        if(data.action === "join_room") {
            const roomID = data.room_id;
            if(rooms[roomID] && rooms[roomID].players.length < rooms[roomID].maxPlayers) {
                rooms[roomID].players.push(playerID);
                sendRoom(roomID);
                sendLobby();
            }
        }

        if(data.action === "start_game") {
            const roomID = data.room_id;
            broadcastRoom(roomID, { action:"start_game" });
        }
    });

    ws.on("close", () => {
        delete players[playerID];
        // töröljük a játékost minden szobából
        for(const roomID in rooms){
            rooms[roomID].players = rooms[roomID].players.filter(p=>p!==playerID);
            if(rooms[roomID].players.length===0) delete rooms[roomID];
        }
        sendLobby();
    });
});

// Lobby info minden játékosnak
function sendLobby(){
    const lobbyData = { action:"lobby_list", rooms: rooms };
    for(const id in players){
        players[id].send(JSON.stringify(lobbyData));
    }
}

// Room info a szobában lévőknek
function sendRoom(roomID){
    const roomData = { action:"room_update", room: rooms[roomID] };
    rooms[roomID].players.forEach(pid => {
        if(players[pid]) players[pid].send(JSON.stringify(roomData));
    });
}

// Üzenet minden szobabeli játékosnak
function broadcastRoom(roomID, obj){
    const msg = JSON.stringify(obj);
    rooms[roomID].players.forEach(pid=>{
        if(players[pid]) players[pid].send(msg);
    });
}
