export const SUPPORTED_LANGUAGES = [
  { key: 'python', label: 'Python 3', monaco: 'python' },
  { key: 'cpp', label: 'C++ (GCC)', monaco: 'cpp' },
  { key: 'java', label: 'Java (OpenJDK)', monaco: 'java' },
  { key: 'javascript', label: 'JavaScript (Node.js)', monaco: 'javascript' },
];

export const DEFAULT_TEMPLATES = {
  python: `import sys

def solve():
    # Write your solution here
    data = sys.stdin.read().strip().split()
    pass

if __name__ == "__main__":
    solve()
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Write your solution here

    return 0;
}
`,
  java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // Write your solution here
    }
}
`,
  javascript: `'use strict';

const fs = require('fs');

function solve(input) {
  // Write your solution here
}

const input = fs.readFileSync(0, 'utf8');
solve(input);
`,
};
