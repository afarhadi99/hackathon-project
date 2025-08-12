from __future__ import annotations
import asyncio
from collections import defaultdict
from typing import Any, Dict, List

class EventBus:
    def __init__(self) -> None:
        self._listeners: Dict[str, List[asyncio.Queue]] = defaultdict(list)
        self._lock = asyncio.Lock()

    async def subscribe(self, project_id: str) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        async with self._lock:
            self._listeners[project_id].append(q)
        return q

    async def unsubscribe(self, project_id: str, q: asyncio.Queue) -> None:
        async with self._lock:
            if project_id in self._listeners:
                try:
                    self._listeners[project_id].remove(q)
                except ValueError:
                    pass

    async def publish(self, project_id: str, event: Dict[str, Any]) -> None:
        async with self._lock:
            listeners = list(self._listeners.get(project_id, []))
        for q in listeners:
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass

event_bus = EventBus()