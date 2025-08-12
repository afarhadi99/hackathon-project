from pydantic import BaseModel, HttpUrl
from typing import List

class BulkURLs(BaseModel):
    urls: List[HttpUrl]