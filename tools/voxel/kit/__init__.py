"""Everything a Graphical game's rooms and streets are made from, ready to place. `from kit import *` and go.

Every piece takes the scene first, then where it stands (the middle of its base, in metres), then usually which way it faces: 0 is towards +z, 90 towards +x.
Colours are material names from src/voxel/materials.json, and every piece lets you change them. See them all at /voxel.html.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from scene import Scene
from smooth import *
from .shapes import *
from .building import *
from .furniture import *
from .tableware import *
from .lamps import *
from .plants import *
from .outdoors import *
from .gothic import *
from .public import *
from .chambers import *
