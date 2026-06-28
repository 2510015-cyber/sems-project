import random
import hashlib
from typing import List, Any, Dict

def get_seeded_random(seed: str) -> random.Random:
    """Create a Random instance from a string seed."""
    # Use SHA256 to create a consistent integer seed from string
    hash_object = hashlib.sha256(seed.encode())
    int_seed = int(hash_object.hexdigest(), 16)
    return random.Random(int_seed)

def shuffle_with_seed(items: List[Any], seed: str) -> List[Any]:
    """Shuffle a list deterministically using a seed."""
    shuffled = list(items)
    rng = get_seeded_random(seed)
    rng.shuffle(shuffled)
    return shuffled

def get_quiz_seed(quiz_id: int, user_id: int, attempt: int) -> str:
    """Generate a unique seed for a quiz attempt."""
    return f"quiz_{quiz_id}_user_{user_id}_attempt_{attempt}"
