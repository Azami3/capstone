"""
Utility to decode a JWT without verifying signature. Prints token claims.

Usage:
    python decode_jwt.py <token>

This requires PyJWT (already in requirements.txt).
"""
import sys
import json
import jwt


def main():
    if len(sys.argv) < 2:
        print('Usage: python decode_jwt.py <token>')
        return
    token = sys.argv[1]
    try:
        claims = jwt.decode(token, options={"verify_signature": False})
        print(json.dumps(claims, indent=2))
    except Exception as e:
        print('Failed to decode token:', e)


if __name__ == '__main__':
    main()
