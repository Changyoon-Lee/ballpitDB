// ball 데이터를 로드하고 렌더링하는 함수
async function loadBalls() {
    try {
        const response = await fetch('data/balls.json');
        const data = await response.json();
        const balls = data.balls;
        
        // basic ball만 필터링 (조합표 x축 y축용)
        const tableBalls = balls.filter(ball => ball.type === 'basic');
        
        // 조합 정보 파싱 (2개 볼 조합만)
        const { combinationMap, specialCombinations, evolutionBalls } = parseCombinations(balls);
        
        // 조합표 렌더링 (basic ball만)
        renderCombinationTable(tableBalls, combinationMap, balls);
        
        // 진화볼과 특수진화볼 렌더링 (tree 형식)
        renderSpecialCombinations(evolutionBalls, specialCombinations, balls);
    } catch (error) {
        console.error('볼 데이터를 불러오는 중 오류가 발생했습니다:', error);
        document.getElementById('ballsGrid').innerHTML = 
            '<div class="loading">데이터를 불러올 수 없습니다.</div>';
    }
}

// 조합 정보를 파싱하는 함수
function parseCombinations(balls) {
    const combinationMap = new Map(); // 2개 볼 조합
    const specialCombinations = []; // 특수진화볼
    const evolutionBalls = []; // 진화볼 (tree 표시용)
    
    balls.forEach(ball => {
        if (ball.combination && ball.type === 'special_evolution') {
            // 특수진화볼
            specialCombinations.push(ball);
        } else if (ball.combination && ball.type === 'evolution') {
            // 진화볼
            evolutionBalls.push(ball);
            
            // 각 조합법 처리 (조합표용 2개 볼 조합만)
            const combinations = Array.isArray(ball.combination) && Array.isArray(ball.combination[0])
                ? ball.combination  // 이미 배열의 배열
                : [ball.combination];  // 단일 배열을 배열의 배열로 변환
            
            combinations.forEach(combination => {
                const ingredients = Array.isArray(combination) ? combination : [];
                
                // 재료가 2개 이상인 경우, 가능한 모든 2개 조합 생성 (basic ball만)
                if (ingredients.length >= 2) {
                    // basic ball만 필터링
                    const basicIngredients = ingredients.filter(id => {
                        const ingredientBall = balls.find(b => b.id === id);
                        return ingredientBall && ingredientBall.type === 'basic';
                    });
                    
                    if (basicIngredients.length >= 2) {
                        // 같은 볼이 여러 개 있는 경우 (예: 흡혈귀 2개)
                        const ballCounts = new Map();
                        basicIngredients.forEach(id => {
                            ballCounts.set(id, (ballCounts.get(id) || 0) + 1);
                        });
                        
                        // 같은 볼 2개 조합 추가
                        ballCounts.forEach((count, id) => {
                            if (count >= 2) {
                                const key = [id, id].sort().join('|');
                                if (!combinationMap.has(key)) {
                                    combinationMap.set(key, ball);
                                }
                            }
                        });
                        
                        // 서로 다른 볼 조합 추가
                        const uniqueIds = Array.from(ballCounts.keys());
                        for (let i = 0; i < uniqueIds.length; i++) {
                            for (let j = i + 1; j < uniqueIds.length; j++) {
                                const key = [uniqueIds[i], uniqueIds[j]].sort().join('|');
                                if (!combinationMap.has(key)) {
                                    combinationMap.set(key, ball);
                                }
                            }
                        }
                    }
                }
            });
        }
    });
    
    return { combinationMap, specialCombinations, evolutionBalls };
}

// combination을 id 리스트로 변환하는 함수
// combination은 이제 배열의 배열 형식: [[id1, id2], [id3, id4]] (여러 조합법 지원)
// 또는 단일 조합법: [[id1, id2]]
function parseCombinationToIds(combination, balls) {
    if (!combination) {
        return [];
    }
    
    // 배열의 배열 형태인 경우 (새로운 형식)
    if (Array.isArray(combination) && combination.length > 0) {
        // 첫 번째 요소가 배열이면 배열의 배열 형식
        if (Array.isArray(combination[0])) {
            // 첫 번째 조합법만 반환 (또는 모든 조합법을 처리하도록 수정 가능)
            return combination[0];
        }
        // 단일 배열인 경우 (기존 호환성)
        else {
            const ingredients = [];
            combination.forEach(item => {
                // 문자열인 경우 (id만)
                if (typeof item === 'string') {
                    ingredients.push(item);
                }
                // 객체인 경우 (기존 호환성)
                else if (item.id) {
                    const count = item.count || 1;
                    for (let i = 0; i < count; i++) {
                        ingredients.push(item.id);
                    }
                }
            });
            return ingredients;
        }
    }
    
    // 문자열 형태인 경우 (기존 호환성)
    return parseCombinationRecipe(combination, balls)[0]?.ingredients || [];
}

// 조합 레시피를 파싱하는 함수
function parseCombinationRecipe(recipe, balls) {
    const results = [];
    
    // "또는" 처리
    if (recipe.includes('또는')) {
        const orParts = recipe.split('또는');
        if (orParts.length === 2) {
            // "흡혈귀 2개 + 어둠 또는 출혈 1개" 형태
            const beforeOr = orParts[0].trim();
            const afterOr = orParts[1].trim();
            
            // "또는" 앞부분 파싱
            const beforeMatches = [...beforeOr.matchAll(/(\S+)\s+(\d+)개/g)];
            const afterMatches = [...afterOr.matchAll(/(\S+)\s+(\d+)개/g)];
            
            if (beforeMatches.length > 0 && afterMatches.length > 0) {
                // 첫 번째 옵션 (또는 앞부분 + 첫 번째 옵션)
                const ingredients1 = [];
                beforeMatches.forEach(match => {
                    const ballName = match[1];
                    const count = parseInt(match[2]);
                    const ball = findBallByName(ballName, balls);
                    if (ball) {
                        for (let i = 0; i < count; i++) {
                            ingredients1.push(ball.id);
                        }
                    }
                });
                const firstOptionBall = findBallByName(afterMatches[0][1], balls);
                if (firstOptionBall) {
                    for (let i = 0; i < parseInt(afterMatches[0][2]); i++) {
                        ingredients1.push(firstOptionBall.id);
                    }
                }
                if (ingredients1.length > 0) {
                    results.push({ ingredients: ingredients1 });
                }
                
                // 두 번째 옵션 (또는 앞부분 + 두 번째 옵션)
                const ingredients2 = [];
                beforeMatches.forEach(match => {
                    const ballName = match[1];
                    const count = parseInt(match[2]);
                    const ball = findBallByName(ballName, balls);
                    if (ball) {
                        for (let i = 0; i < count; i++) {
                            ingredients2.push(ball.id);
                        }
                    }
                });
                // "또는" 뒤의 두 번째 옵션 찾기 (예: "출혈")
                const secondOptionName = afterOr.replace(/\d+개/g, '').trim();
                const secondOptionBall = findBallByName(secondOptionName, balls);
                if (secondOptionBall) {
                    const count = afterMatches[0] ? parseInt(afterMatches[0][2]) : 1;
                    for (let i = 0; i < count; i++) {
                        ingredients2.push(secondOptionBall.id);
                    }
                }
                if (ingredients2.length > 0 && ingredients2.join('|') !== ingredients1.join('|')) {
                    results.push({ ingredients: ingredients2 });
                }
            }
        }
    } else {
        // "A 2개 + B 1개" 형태 파싱
        const countPattern = /(\S+)\s+(\d+)개/g;
        const matches = [...recipe.matchAll(countPattern)];
        
        if (matches.length > 0) {
            const ingredients = [];
            matches.forEach(match => {
                const ballName = match[1];
                const count = parseInt(match[2]);
                const ball = findBallByName(ballName, balls);
                if (ball) {
                    for (let i = 0; i < count; i++) {
                        ingredients.push(ball.id);
                    }
                }
            });
            if (ingredients.length > 0) {
                results.push({ ingredients });
            }
        } else {
            // "A + B + C" 형태 파싱
            const parts = recipe.split('+').map(p => p.trim());
            const ingredients = [];
            parts.forEach(part => {
                const ball = findBallByName(part, balls);
                if (ball) {
                    ingredients.push(ball.id);
                }
            });
            if (ingredients.length > 0) {
                results.push({ ingredients });
            }
        }
    }
    
    return results;
}

// 볼 이름으로 볼 찾기
function findBallByName(name, balls) {
    return balls.find(ball => ball.name === name || ball.name.includes(name) || name.includes(ball.name));
}

// 조합표 렌더링 함수
function renderCombinationTable(tableBalls, combinationMap, allBalls) {
    const grid = document.getElementById('ballsGrid');
    
    if (tableBalls.length === 0) {
        grid.innerHTML = '<div class="loading">볼 데이터가 없습니다.</div>';
        return;
    }
    
    // 조합표 HTML 생성
    let html = '<table class="combination-table">';
    
    // 헤더 행 (첫 번째 행)
    html += '<thead><tr>';
    html += '<th class="corner-cell"></th>'; // 왼쪽 상단 빈 칸
    tableBalls.forEach(ball => {
        html += `<th class="header-cell" data-ball-id="${ball.id}">
            <div class="header-ball">
                <img src="${ball.image}" alt="${ball.name}" class="header-image" 
                     onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect fill=%22%23ddd%22 width=%2240%22 height=%2240%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%228%22%3E?%3C/text%3E%3C/svg%3E'">
            </div>
        </th>`;
    });
    html += '</tr></thead>';
    
    // 데이터 행들
    html += '<tbody>';
    tableBalls.forEach((rowBall, rowIndex) => {
        html += '<tr>';
        
        // 왼쪽 헤더 셀
        html += `<th class="header-cell" data-ball-id="${rowBall.id}">
            <div class="header-ball">
                <img src="${rowBall.image}" alt="${rowBall.name}" class="header-image" 
                     onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect fill=%22%23ddd%22 width=%2240%22 height=%2240%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%228%22%3E?%3C/text%3E%3C/svg%3E'">
            </div>
        </th>`;
        
        // 데이터 셀들
        tableBalls.forEach((colBall, colIndex) => {
            if (rowIndex === colIndex) {
                // 같은 볼끼리는 항상 대각선 표시
                html += '<td class="data-cell empty-cell diagonal-cell"></td>';
            } else {
                // 조합 가능 여부 확인
                const sortedIds = [rowBall.id, colBall.id].sort();
                const key = sortedIds.join('|');
                const resultBall = combinationMap.get(key);
                
                if (resultBall) {
                    // 조합 가능 - 결과 볼 표시
                    html += `<td class="data-cell combination-cell">
                        <div class="result-ball" data-ball-id="${resultBall.id}">
                            <img src="${resultBall.image}" alt="${resultBall.name}" class="result-image" 
                                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect fill=%22%23ddd%22 width=%2240%22 height=%2240%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%228%22%3E?%3C/text%3E%3C/svg%3E'">
                        </div>
                    </td>`;
                } else {
                    // 조합 불가능 - 빈 칸
                    html += '<td class="data-cell empty-cell"></td>';
                }
            }
        });
        
        html += '</tr>';
    });
    html += '</tbody>';
    
    html += '</table>';
    
    grid.innerHTML = html;
    
    // 조합표를 정사각형으로 만들기
    const table = grid.querySelector('.combination-table');
    if (table) {
        // 화면 크기에 따라 셀 크기 조정
        const isMobile = window.innerWidth <= 768;
        const cellSize = isMobile ? 80 : 45;
        // 테이블 크기 = (볼 개수 + 1) x 셀 크기 (왼쪽 상단 빈 칸 포함)
        const tableSize = (tableBalls.length + 1) * cellSize;
        table.style.width = `${tableSize}px`;
        table.style.height = `${tableSize}px`;
    }
    
    // hover 이벤트 추가
    setupHoverEvents(allBalls);
}

// hover 이벤트 설정
function setupHoverEvents(balls) {
    // 헤더 볼 hover
    const headerCells = document.querySelectorAll('.header-cell[data-ball-id]');
    headerCells.forEach(element => {
        const ballId = element.getAttribute('data-ball-id');
        const ball = balls.find(b => b.id === ballId);
        
        if (ball) {
            element.addEventListener('mouseenter', () => {
                showDescription(element, ball, balls);
            });
            element.addEventListener('mouseleave', () => {
                hideDescription(element);
            });
        }
    });
    
    // 결과 볼 hover
    const resultBalls = document.querySelectorAll('.result-ball');
    resultBalls.forEach(element => {
        const ballId = element.getAttribute('data-ball-id');
        const ball = balls.find(b => b.id === ballId);
        
        if (ball) {
            element.addEventListener('mouseenter', () => {
                showDescription(element, ball, balls);
            });
            element.addEventListener('mouseleave', () => {
                hideDescription(element);
            });
        }
    });
}

// combination을 텍스트로 변환하는 함수
// combination은 배열의 배열 형식: [[id1, id2], [id3, id4]] (여러 조합법 지원)
function combinationToText(combination, balls) {
    if (!combination) {
        return '';
    }
    
    // 배열의 배열 형태인 경우 (새로운 형식)
    if (Array.isArray(combination) && combination.length > 0) {
        // 첫 번째 요소가 배열이면 배열의 배열 형식
        if (Array.isArray(combination[0])) {
            // 여러 조합법을 " 또는 "로 연결
            return combination.map(combo => {
                return combo.map(item => {
                    // 문자열인 경우 (id)
                    if (typeof item === 'string') {
                        const ball = balls.find(b => b.id === item);
                        return ball ? ball.name : item;
                    }
                    // 객체인 경우 (기존 호환성)
                    else if (item.id) {
                        const ball = balls.find(b => b.id === item.id);
                        const name = ball ? ball.name : item.id;
                        const count = item.count || 1;
                        return count > 1 ? `${name} ${count}개` : name;
                    }
                    return item;
                }).join(' + ');
            }).join(' 또는 ');
        }
        // 단일 배열인 경우 (기존 호환성)
        else {
            return combination.map(item => {
                // 문자열인 경우
                if (typeof item === 'string') {
                    const ball = balls.find(b => b.id === item);
                    return ball ? ball.name : item;
                }
                // 객체인 경우 (기존 호환성)
                else if (item.id) {
                    const ball = balls.find(b => b.id === item.id);
                    const name = ball ? ball.name : item.id;
                    const count = item.count || 1;
                    return count > 1 ? `${name} ${count}개` : name;
                }
                return item;
            }).join(' + ');
        }
    }
    
    return combination;
}

// description을 HTML로 변환하는 함수
function formatDescription(description) {
    if (!description) {
        return '';
    }
    
    // 배열인 경우 각 항목을 줄바꿈으로 연결
    if (Array.isArray(description)) {
        return description.map(desc => desc.trim()).filter(desc => desc).join('<br>');
    }
    
    // 문자열인 경우 그대로 반환 (기존 호환성)
    return description;
}

// 설명 표시
function showDescription(element, ball, balls = []) {
    // 기존 tooltip이 있으면 제거 (body에 직접 추가하기 위해)
    const existingTooltip = document.querySelector('.ball-tooltip[data-ball-id="' + ball.id + '"]');
    if (existingTooltip) {
        existingTooltip.remove();
    }
    
    // tooltip을 body에 직접 추가하여 z-index 문제 해결
    const tooltip = document.createElement('div');
    tooltip.className = 'ball-tooltip';
    tooltip.setAttribute('data-ball-id', ball.id);
    const combinationText = combinationToText(ball.combination, balls);
    const descriptionHtml = formatDescription(ball.description);
    tooltip.innerHTML = `
        <div class="tooltip-name">${ball.name}</div>
        <div class="tooltip-description">${descriptionHtml}</div>
        ${ball.combination ? `<div class="tooltip-combination"><strong>조합법:</strong> ${combinationText}</div>` : ''}
    `;
    document.body.appendChild(tooltip);
    
    // tooltip 위치 조정 (화면 밖으로 나가지 않도록)
    // tree-ball인 경우 이미지 요소를 기준으로 위치 계산
    const imageElement = element.querySelector('.tree-image');
    const targetElement = imageElement || element;
    const rect = targetElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 10;
    
    // tooltip을 fixed positioning으로 변경하여 card 밖으로 나가도 보이도록
    tooltip.style.position = 'fixed';
    
    // tooltip 표시 후 크기 측정
    tooltip.style.display = 'block';
    tooltip.style.visibility = 'hidden';
    const tooltipRect = tooltip.getBoundingClientRect();
    tooltip.style.visibility = 'visible';
    
    // 기본 위치: 위쪽 중앙
    const elementCenterX = rect.left + (rect.width / 2);
    const tooltipHalfWidth = tooltipRect.width / 2;
    let left = elementCenterX - tooltipHalfWidth;
    let top = rect.top - tooltipRect.height - margin;
    
    // 오른쪽으로 넘어가는 경우
    if (left + tooltipRect.width > viewportWidth - margin) {
        left = viewportWidth - tooltipRect.width - margin;
    }
    // 왼쪽으로 넘어가는 경우
    if (left < margin) {
        left = margin;
    }
    
    // 위쪽으로 넘어가는 경우 (아래쪽에 표시)
    let position = 'top';
    if (top < margin) {
        top = rect.bottom + margin;
        position = 'bottom';
    }
    
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.bottom = 'auto';
    tooltip.style.right = 'auto';
    tooltip.style.transform = 'none';
    tooltip.style.marginTop = '0';
    tooltip.style.marginBottom = '0';
    tooltip.setAttribute('data-position', position);
}

// 설명 숨기기
function hideDescription(element) {
    // element에서 ball-id를 찾아서 해당 tooltip 제거
    const ballId = element.getAttribute('data-ball-id');
    if (ballId) {
        const tooltip = document.querySelector('.ball-tooltip[data-ball-id="' + ballId + '"]');
        if (tooltip) {
            tooltip.remove();
        }
    } else {
        // 기존 방식 (element 내부 tooltip)
        const tooltip = element.querySelector('.ball-tooltip');
        if (tooltip) {
            tooltip.remove();
        }
    }
}

// 조합 정보를 tree 구조로 변환하는 함수
function buildCombinationTree(ball, balls, visited = new Set(), combinationIndex = 0) {
    if (!ball.combination || visited.has(ball.id)) {
        return {
            ball: ball,
            children: [],
            combinationIndex: combinationIndex
        };
    }
    
    visited.add(ball.id);
    const children = [];
    
    // 여러 조합법이 있는 경우 처리
    let combinations = [];
    if (Array.isArray(ball.combination) && ball.combination.length > 0) {
        if (Array.isArray(ball.combination[0])) {
            // 배열의 배열 형식: [[id1, id2], [id3, id4]]
            combinations = ball.combination;
        } else {
            // 단일 배열 형식: [id1, id2]
            combinations = [ball.combination];
        }
    }
    
    // 현재 조합법의 재료들
    const currentCombination = combinations[combinationIndex] || combinations[0] || [];
    
    // 각 재료에 대해 tree 생성
    currentCombination.forEach(ingredientId => {
        const ingredientBall = balls.find(b => b.id === ingredientId);
        if (ingredientBall) {
            // 진화볼인 경우 재귀적으로 tree 구성
            if (ingredientBall.type === 'evolution' || ingredientBall.type === 'special_evolution') {
                children.push(buildCombinationTree(ingredientBall, balls, new Set(visited), 0));
            } else {
                // 기본 볼인 경우 leaf 노드
                children.push({
                    ball: ingredientBall,
                    children: [],
                    combinationIndex: 0
                });
            }
        }
    });
    
    return {
        ball: ball,
        children: children,
        combinationIndex: combinationIndex,
        allCombinations: combinations
    };
}

// tree 노드 렌더링 함수
function renderTreeNode(node, balls, level = 0) {
    const ball = node.ball;
    const levelClass = level > 0 ? ' tree-node-level-' + level : '';
    let html = `<div class="tree-node${levelClass}">`;
    
    // 볼 이미지와 이름
    html += `<div class="tree-ball" data-ball-id="${ball.id}">
        <img src="${ball.image}" alt="${ball.name}" class="tree-image" 
             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%228%22%3E?%3C/text%3E%3C/svg%3E'">
        <div class="tree-name">${ball.name}</div>
    </div>`;
    
    // 자식 노드들
    if (node.children.length > 0 || (node.allCombinations && node.allCombinations.length > 1)) {
        html += '<div class="tree-children">';
        
        // 여러 조합법이 있는 경우 처리
        if (node.allCombinations && node.allCombinations.length > 1) {
            // 공통 재료 찾기
            const firstCombo = node.allCombinations[0];
            const commonIngredients = [];
            const differentIngredients = [];
            
            // 첫 번째 조합법의 재료들
            firstCombo.forEach(ingredientId => {
                // 모든 조합법에 공통으로 있는지 확인
                const isCommon = node.allCombinations.every(combo => combo.includes(ingredientId));
                if (isCommon) {
                    commonIngredients.push(ingredientId);
                } else {
                    differentIngredients.push(ingredientId);
                }
            });
            
            // 다른 조합법에서만 나타나는 재료들 찾기
            node.allCombinations.slice(1).forEach(combo => {
                const uniqueInThisCombo = combo.filter(id => !firstCombo.includes(id));
                uniqueInThisCombo.forEach(id => {
                    if (!differentIngredients.includes(id)) {
                        differentIngredients.push(id);
                    }
                });
            });
            
            // 공통 재료를 별도 tree-node로 렌더링
            commonIngredients.forEach(ingredientId => {
                const ingredientBall = balls.find(b => b.id === ingredientId);
                if (ingredientBall) {
                    const childNode = {
                        ball: ingredientBall,
                        children: [],
                        combinationIndex: 0
                    };
                    if (ingredientBall.type === 'evolution' || ingredientBall.type === 'special_evolution') {
                        const childTree = buildCombinationTree(ingredientBall, balls, new Set(), 0);
                        childNode.children = [childTree];
                    }
                    html += '<div class="tree-branch">';
                    html += '<div class="tree-connector"></div>';
                    html += renderTreeNode(childNode, balls, level + 1);
                    html += '</div>';
                }
            });
            
            // 선택적 재료들을 하나의 tree-node 안에 여러 tree-ball로 렌더링
            if (differentIngredients.length > 0) {
                html += '<div class="tree-branch">';
                html += '<div class="tree-connector"></div>';
                html += '<div class="tree-node">';
                
                // 선택적 재료들을 tree-ball로 렌더링
                differentIngredients.forEach((ingredientId, idx) => {
                    const ingredientBall = balls.find(b => b.id === ingredientId);
                    if (ingredientBall) {
                        if (idx > 0) {
                            html += `<div>or</div>`;
                        }
                        html += `<div class="tree-ball" data-ball-id="${ingredientBall.id}">
                            <img src="${ingredientBall.image}" alt="${ingredientBall.name}" class="tree-image" 
                                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%228%22%3E?%3C/text%3E%3C/svg%3E'">
                            <div class="tree-name">${ingredientBall.name}</div>
                        </div>`;
                    }
                });
                
                html += '</div>'; // tree-node
                html += '</div>'; // tree-branch
            }
        } else {
            // 단일 조합법인 경우 기존 로직
            node.children.forEach((child, index) => {
                html += '<div class="tree-branch">';
                html += '<div class="tree-connector"></div>';
                html += renderTreeNode(child, balls, level + 1);
                html += '</div>';
            });
        }
        
        html += '</div>';
    }
    
    html += '</div>';
    return html;
}

// 특수진화볼 렌더링 함수 (tree 형식)
function renderSpecialCombinations(evolutionBalls, specialBalls, balls) {
    const container = document.getElementById('specialCombinations');

    if (specialBalls.length === 0) {
        container.style.display = 'none';
        return;
    }

    let html = '';
    html += '<h2 class="special-title">특수 진화볼</h2>';
    html += '<div class="special-combinations-grid">';

    specialBalls.forEach(ball => {
        const tree = buildCombinationTree(ball, balls);

        html += `
        <div class="special-combination-card">
            <div class="tree-container">
                ${renderTreeNode(tree, balls)}
            </div>
        </div>`;
    });

    html += '</div>';
    container.innerHTML = html;


    /* ------------------------------
        가로선 및 overlay 계산
    ------------------------------ */
    setTimeout(() => {
        const treeContainers = container.querySelectorAll('.tree-children');

        treeContainers.forEach(childrenEl => {
            const branches = childrenEl.querySelectorAll('.tree-branch');
            if (branches.length === 0) return;

            const firstBranch = branches[0];
            const lastBranch = branches[branches.length - 1];

            // 최초/마지막 노드
            const firstNode = firstBranch.querySelector('.tree-node') ||
                              firstBranch.querySelector('.tree-ball');
            const lastVertical = lastBranch.querySelector('.tree-branch::before') ||
                                 lastBranch;

            if (!firstNode || !lastBranch) return;

            const childrenRect = childrenEl.getBoundingClientRect();
            const firstRect = firstNode.getBoundingClientRect();
            const lastRect = lastBranch.getBoundingClientRect();

            // 좌표 계산 (childrenEl 기준 좌표로 변환)
            const firstCenter =
                firstRect.left + firstRect.width / 2 - childrenRect.left;

            const lastCenter =
                lastRect.left + lastRect.width / 2 - childrenRect.left;


            /* ------------------------
                가로선(dom 요소) 생성
            ------------------------- */
            let hLine = childrenEl.querySelector('.tree-hline');
            if (!hLine) {
                hLine = document.createElement('div');
                hLine.className = 'tree-hline';
                childrenEl.appendChild(hLine);
            }

            // 가로선 확정
            hLine.style.left = `${firstCenter}px`;
            hLine.style.width = `${lastCenter - firstCenter}px`;


             /* ------------------------
                 overlay 생성 (right clipping)
             ------------------------- */
             let overlay = childrenEl.querySelector('.line-overlay');
             if (!overlay) {
                 overlay = document.createElement('div');
                 overlay.className = 'line-overlay';
                 childrenEl.appendChild(overlay);
             }

             // layer를 구분하기 위해 부모 tree-node의 level 확인
             const parentTreeNode = childrenEl.closest('.tree-node');
             let isLevel0ToLevel1 = false;
             
             if (parentTreeNode) {
                 // 부모가 level-0인 경우 (level 클래스가 없거나 level-0)
                 // 즉, level0과 level1 사이의 가로선
                 if (!parentTreeNode.classList.contains('tree-node-level-1') && 
                     !parentTreeNode.classList.contains('tree-node-level-2')) {
                     isLevel0ToLevel1 = true;
                 }
             } else {
                 // 부모가 없으면 level-0으로 간주 (level0과 level1 사이)
                 isLevel0ToLevel1 = true;
             }

             overlay.style.position = 'absolute';
             overlay.style.top = `0`;
             overlay.style.height = `2px`;
             overlay.style.background = `white`;
             overlay.style.zIndex = `5`;

             // level0과 level1 사이만 left를 -40px 조정, 나머지는 정위치
             if (isLevel0ToLevel1) {
                 overlay.style.left = `${lastCenter - 40}px`;
                 overlay.style.width = `${childrenRect.width - lastCenter + 40}px`;
             } else {
                 overlay.style.left = `${lastCenter}px`;
                 overlay.style.width = `${childrenRect.width - lastCenter}px`;
             }
        });
    }, 0);


    // hover 옵션
    setupSpecialHoverEvents(balls);
}


// 특수 조합 hover 이벤트 설정
function setupSpecialHoverEvents(balls) {
    // tree 내부 볼 hover (특수진화볼 포함 모든 볼)
    const treeBalls = document.querySelectorAll('.tree-ball[data-ball-id]');
    treeBalls.forEach(element => {
        const ballId = element.getAttribute('data-ball-id');
        const ball = balls.find(b => b.id === ballId);
        
        if (ball) {
            element.addEventListener('mouseenter', () => {
                showDescription(element, ball, balls);
            });
            element.addEventListener('mouseleave', () => {
                hideDescription(element);
            });
        }
    });
}

// 페이지 로드 시 볼 데이터 로드
document.addEventListener('DOMContentLoaded', loadBalls);
