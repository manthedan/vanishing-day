"""Sixteen worlds are built on one machine that also has other people's work to do. Heavy scripts take one of a few places, and wait while memory is short.

Used by paint.py on import. A script that doesn't import paint but works on big arrays should do:  import queue_up  (tools/ on sys.path).
"""
import fcntl, os, sys, time, tempfile
PLACES, NEED_GB, PATIENCE = 5, 5., 540


def free_gb():
    if not os.path.exists("/proc/meminfo"): return float("inf")                    # only Linux says; elsewhere just the places are counted
    with open("/proc/meminfo") as f: return next(int(l.split()[1]) for l in f if l.startswith("MemAvailable"))/1048576


def _take():
    for i in range(PLACES):
        f = open(os.path.join(tempfile.gettempdir(), f"step-into-place-{i}.lock"), "w")
        try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); return f
        except OSError: f.close()


def wait():
    """Returns once there is a free place and enough memory. The place is given back when the script ends."""
    if os.environ.get("STEP_INTO_PLACE"): return                                   # started by a script that already has one
    t = time.time(); said = False
    while True:
        place = _take() if free_gb() > NEED_GB else None
        if place: os.environ["STEP_INTO_PLACE"] = "1"; os.nice(5); return place
        if not said: print(f"queue_up: waiting for a place ({free_gb():.1f} GB of memory free, {NEED_GB:.0f} needed; at most {PLACES} heavy scripts at once)", file=sys.stderr, flush=True); said = True
        if time.time()-t > PATIENCE: sys.exit("queue_up: still no room after nine minutes. Nothing is wrong with your script: carry on with writing or looking, and run it again in a few minutes.")
        time.sleep(3)


PLACE = wait()
