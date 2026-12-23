"""Exercise the audit with an disconnected homepage. Leave site files untouched."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import runpy

original = Path.read_text


def fixture(path, *args, **kwargs):
    source = original(path, *args, **kwargs)
    if path.name == 'index.html':
        # Remove outgoing anchors but leave the canonical and metadata intact.
        return source.replace('<a ', '<span ')
    return source


log = StringIO()
with patch.object(Path, 'read_text', fixture), redirect_stdout(log):
    try:
        runpy.run_path('scripts/seo/audit.py', run_name='__main__')
    except SystemExit as result:
        assert result.code == 1
    else:
        raise AssertionError('Expected the disconnected site to fail')
assert 'unreachable from homepage' in log.getvalue()
print('Disconnected site rejected')
