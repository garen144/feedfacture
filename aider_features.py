#!/usr/bin/env python3
"""
Aider-like Features for OpenCode
Adds git auto-commit, repo mapping, linting, and testing features
Works with opencode's built-in minimax model
"""

import os
import re
import subprocess
import json
from pathlib import Path
from datetime import datetime

PROJECT_ROOT = Path("D:/FEEDFACTURE")

def get_git_diff():
    """Get git diff of changes"""
    try:
        result = subprocess.run(
            ["git", "diff", "--staged"],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            return result.stdout
    except Exception:
        pass
    return ""

def get_git_status():
    """Get git status"""
    try:
        result = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            return result.stdout
    except Exception:
        pass
    return ""

def git_add_all():
    """Stage all changes"""
    try:
        result = subprocess.run(
            ["git", "add", "-A"],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True
        )
        return result.returncode == 0
    except Exception:
        return False

def git_commit(message):
    """Commit with message"""
    try:
        result = subprocess.run(
            ["git", "commit", "-m", message],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True
        )
        return result.returncode == 0, result.stdout + result.stderr
    except Exception:
        return False, ""

def generate_commit_message():
    """Generate commit message based on changes using simple heuristics"""
    status = get_git_status()
    diff = get_git_diff()
    
    if not status:
        return "No changes to commit"
    
    files = [line[3:].strip() for line in status.strip().split('\n') if line]
    
    patterns = {
        "add": r"^\?\?|A  ",
        "modify": r"^M |^M\t",
        "delete": r"^D |^D\t",
    }
    
    added = []
    modified = []
    deleted = []
    
    for f in files:
        full = f"git diff --staged -- {f}"
        try:
            result = subprocess.run(
                ["git", "diff", "--staged", "--", f],
                cwd=PROJECT_ROOT,
                capture_output=True,
                text=True
            )
            if "new file" in result.stdout.lower():
                added.append(f)
            elif "deleted" in result.stdout.lower():
                deleted.append(f)
            else:
                modified.append(f)
        except:
            modified.append(f)
    
    msg_parts = []
    if added:
        msg_parts.append(f"add: {', '.join(added[:3])}")
        if len(added) > 3:
            msg_parts.append(f" (+{len(added)-3} more)")
    if modified:
        msg_parts.append(f"update: {', '.join(modified[:3])}")
        if len(modified) > 3:
            msg_parts.append(f" (+{len(modified)-3} more)")
    if deleted:
        msg_parts.append(f"remove: {', '.join(deleted[:3])}")
    
    if not msg_parts:
        msg_parts = ["update files"]
    
    return "".join(msg_parts)

def auto_commit():
    """Auto-commit all changes with sensible message"""
    status = get_git_status()
    if not status.strip():
        print("No changes to commit")
        return False
    
    git_add_all()
    msg = generate_commit_message()
    success, output = git_commit(msg)
    if success:
        print(f"Committed: {msg}")
    else:
        print(f"Commit failed: {output}")
    return success

def map_repo():
    """Generate repository map like aider"""
    ignore_dirs = {'.git', 'node_modules', '__pycache__', '.venv', 'dist', '.ruff_cache'}
    ignore_exts = {'.pyc', '.pyo', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg'}
    
    structure = {}
    
    def scan(path, prefix=""):
        try:
            for item in sorted(path.iterdir()):
                if item.name.startswith('.') or item.name in ignore_dirs:
                    continue
                if item.suffix in ignore_exts:
                    continue
                
                rel = item.relative_to(PROJECT_ROOT)
                rel_str = str(rel)
                
                if item.is_dir():
                    structure[rel_str + "/"] = "directory"
                    scan(item, prefix + "  ")
                else:
                    size = item.stat().st_size
                    structure[rel_str] = f"file ({size}b)"
        except PermissionError:
            pass
    
    scan(PROJECT_ROOT)
    
    output = ["# Repository Structure", ""]
    for path, type_ in sorted(structure.items()):
        output.append(f"- {path} [{type_}]")
    
    return "\n".join(output)

def get_file_context(file_path, max_lines=100):
    """Get file context for AI"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            lines = f.readlines()[:max_lines]
        return f"File: {file_path}\n" + "".join(f"{i+1}: {l}" for i, l in enumerate(lines))
    except Exception as e:
        return f"Error reading {file_path}: {e}"

def run_lint():
    """Run linter"""
    lint_commands = [
        ["python", "-m", "ruff", "check", "."],
        ["npm", "run", "lint"],
        ["python", "-m", "flake8", "."],
    ]
    
    for cmd in lint_commands:
        try:
            result = subprocess.run(
                cmd,
                cwd=PROJECT_ROOT,
                capture_output=True,
                text=True,
                timeout=60
            )
            if result.returncode in [0, 1]:
                return cmd[0], result.stdout + result.stderr
        except FileNotFoundError:
            continue
        except subprocess.TimeoutExpired:
            continue
    
    return None, "No linter found"

def run_tests():
    """Run tests"""
    test_commands = [
        ["npm", "test"],
        ["python", "-m", "pytest"],
        ["python", "-m", "unittest", "discover"],
    ]
    
    for cmd in test_commands:
        try:
            result = subprocess.run(
                cmd,
                cwd=PROJECT_ROOT,
                capture_output=True,
                text=True,
                timeout=120
            )
            return cmd[0], result.stdout + result.stderr
        except FileNotFoundError:
            continue
        except subprocess.TimeoutExpired:
            continue
    
    return None, "No test framework found"

def analyze_codebase():
    """Quick codebase analysis"""
    stats = {
        "files": 0,
        "lines": 0,
        "languages": {},
    }
    
    ext_map = {
        ".js": "javascript",
        ".jsx": "javascript",
        ".py": "python",
        ".html": "html",
        ".css": "css",
        ".json": "json",
    }
    
    ignore_dirs = {'.git', 'node_modules', '__pycache__', '.venv', 'dist'}
    
    for path in PROJECT_ROOT.rglob("*"):
        if any(i in path.parts for i in ignore_dirs):
            continue
        if path.is_file():
            ext = path.suffix
            if ext in ext_map:
                lang = ext_map[ext]
                stats["languages"][lang] = stats["languages"].get(lang, 0) + 1
                stats["files"] += 1
                try:
                    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                        stats["lines"] += len(f.readlines())
                except:
                    pass
    
    return stats

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python aider_features.py <command>")
        print("Commands:")
        print("  map        - Show repository structure")
        print("  status     - Show git status")
        print("  commit     - Auto-commit all changes")
        print("  lint       - Run linter")
        print("  test       - Run tests")
        print("  analyze    - Show codebase stats")
        sys.exit(1)
    
    cmd = sys.argv[1]
    
    if cmd == "map":
        print(map_repo())
    elif cmd == "status":
        print(get_git_status() or "No changes")
    elif cmd == "commit":
        auto_commit()
    elif cmd == "lint":
        tool, output = run_lint()
        if tool:
            print(f"=== {tool} output ===")
            print(output)
        else:
            print(output)
    elif cmd == "test":
        tool, output = run_tests()
        if tool:
            print(f"=== {tool} output ===")
            print(output)
        else:
            print(output)
    elif cmd == "analyze":
        stats = analyze_codebase()
        print(f"=== Codebase Stats ===")
        print(f"Files: {stats['files']}")
        print(f"Lines: {stats['lines']}")
        print(f"Languages: {stats['languages']}")
    else:
        print(f"Unknown command: {cmd}")
