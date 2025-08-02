import asyncio
import websockets
from detect import detect_fall

clients = set()

async def handler(websocket):
    print("有客户端尝试连接")
    clients.add(websocket)
    try:
        await websocket.wait_closed()
    finally:
        clients.remove(websocket)

async def detect_and_broadcast():
    while True:
        if detect_fall():
            for ws in clients:
                await ws.send("fall_detected")
        await asyncio.sleep(0.01)

async def main():
    print("WebSocket 服务即将启动，监听 0.0.0.0:8765")
    async with websockets.serve(handler, "0.0.0.0", 8765):  # ← 不写 path
        await detect_and_broadcast()

if __name__ == "__main__":
    asyncio.run(main())