// 패시브 데이터를 로드하고 렌더링하는 함수
async function loadPassives() {
    try {
        const response = await fetch('data/passives.json');
        const data = await response.json();
        const passives = data.passives;
        
        // 기본 패시브와 진화 패시브 분리
        const basicPassives = passives.filter(p => p.type === 'basic');
        const evolutionPassives = passives.filter(p => p.type === 'evolution');
        
        // 기본 패시브 렌더링
        renderPassives(basicPassives, 'basicPassives');
        
        // 진화 패시브 렌더링 (tree 형식)
        if (evolutionPassives.length > 0) {
            renderEvolutionPassives(evolutionPassives, passives);
        } else {
            document.getElementById('evolutionPassives').style.display = 'none';
        }
        
        // hover 이벤트 설정
        setupHoverEvents(passives);
    } catch (error) {
        console.error('패시브 데이터를 불러오는 중 오류가 발생했습니다:', error);
        document.getElementById('basicPassives').innerHTML = 
            '<div class="loading">데이터를 불러올 수 없습니다.</div>';
    }
}

// 패시브 렌더링 함수
function renderPassives(passives, containerId) {
    const container = document.getElementById(containerId);
    
    if (passives.length === 0) {
        container.innerHTML = '<div class="loading">패시브 데이터가 없습니다.</div>';
        return;
    }
    
    let html = '';
    passives.forEach(passive => {
        const combinationText = combinationToText(passive.combination, passives);
        
        html += `<div class="passive-card" data-passive-id="${passive.id}">
            <img src="${passive.image}" alt="${passive.name}" class="passive-image" 
                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22%3E%3Crect fill=%22%23ddd%22 width=%2280%22 height=%2280%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22%3E이미지 없음%3C/text%3E%3C/svg%3E'">
            <div class="passive-name">${passive.name}</div>
        </div>`;
    });
    
    container.innerHTML = html;
}

// 진화 패시브 렌더링
function renderEvolutionPassives(evolutionPassives, allPassives) {
    const container = document.getElementById('evolutionPassives');
    const grid = container.querySelector('.passives-grid') || container;
    
    let html = '<div class="passives-grid">';
    
    evolutionPassives.forEach(passive => {
        const combinationText = combinationToText(passive.combination, allPassives);
        
        // 조합 재료 이미지들 생성
        const ingredientImages = getCombinationIngredientImages(passive, allPassives);
        
        html += `<div class="passive-card evolution-passive-card" data-passive-id="${passive.id}">
            <img src="${passive.image}" alt="${passive.name}" class="passive-image" 
                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22%3E%3Crect fill=%22%23ddd%22 width=%2280%22 height=%2280%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22%3E이미지 없음%3C/text%3E%3C/svg%3E'">
            <div class="passive-name">${passive.name}</div>
            ${ingredientImages.length > 0 ? `
            <div class="combination-ingredients">
                <div class="ingredients-label">조합법:</div>
                <div class="ingredients-images">
                    ${ingredientImages.map(img => `<img src="${img.image}" alt="${img.name}" class="ingredient-image" title="${img.name}">`).join('')}
                </div>
            </div>
            ` : ''}
        </div>`;
    });
    
    html += '</div>';
    grid.innerHTML = html;
}

// 조합 재료 이미지들 가져오기
function getCombinationIngredientImages(passive, allPassives) {
    if (!passive.combination) {
        return [];
    }
    
    const ingredients = parsePassiveCombinationToIds(passive.combination, allPassives);
    const images = [];
    
    ingredients.forEach(ingredientId => {
        const ingredientPassive = allPassives.find(p => p.id === ingredientId);
        if (ingredientPassive) {
            images.push({
                id: ingredientPassive.id,
                name: ingredientPassive.name,
                image: ingredientPassive.image
            });
        }
    });
    
    return images;
}

// description을 포맷팅하는 함수 (배열을 <br>로 연결)
function formatDescription(description) {
    if (Array.isArray(description)) {
        return description.join('<br>');
    }
    return description || '';
}

// 패시브 combination을 id 리스트로 변환
function parsePassiveCombinationToIds(combination, passives) {
    if (!combination) {
        return [];
    }
    
    if (Array.isArray(combination) && combination.length > 0) {
        if (Array.isArray(combination[0])) {
            return combination[0]; // 첫 번째 조합법만 사용
        } else {
            return combination;
        }
    }
    
    return [];
}

// combination을 텍스트로 변환하는 함수
function combinationToText(combination, passives) {
    if (!combination) {
        return '';
    }
    
    if (Array.isArray(combination) && combination.length > 0) {
        if (Array.isArray(combination[0])) {
            // 배열의 배열 형식
            return combination.map(combo => {
                return combo.map(id => {
                    const passive = passives.find(p => p.id === id);
                    return passive ? passive.name : id;
                }).join(' + ');
            }).join(' 또는 ');
        } else {
            // 단일 배열 형식
            return combination.map(id => {
                const passive = passives.find(p => p.id === id);
                return passive ? passive.name : id;
            }).join(' + ');
        }
    }
    
    return combination;
}

// hover 이벤트 설정
function setupHoverEvents(passives) {
    const cards = document.querySelectorAll('.passive-card');
    
    cards.forEach(card => {
        const passiveId = card.getAttribute('data-passive-id');
        const passive = passives.find(p => p.id === passiveId);
        
        if (passive) {
            card.addEventListener('mouseenter', () => {
                showDescription(card, passive, passives);
            });
            card.addEventListener('mouseleave', () => {
                hideDescription(card, passive);
            });
        }
    });
}

// 설명 표시
function showDescription(element, passive, passives) {
    // 기존 tooltip 제거
    const existingTooltip = document.querySelector(`.passive-tooltip[data-passive-id="${passive.id}"]`);
    if (existingTooltip) {
        existingTooltip.remove();
    }
    
    // tooltip을 body에 직접 추가하여 z-index 문제 해결
    const tooltip = document.createElement('div');
    tooltip.className = 'passive-tooltip';
    tooltip.setAttribute('data-passive-id', passive.id);
    
    // tooltip 내용 생성
    const combinationText = combinationToText(passive.combination, passives);
    tooltip.innerHTML = `
        <div class="tooltip-name">${passive.name}</div>
        <div class="tooltip-description">${formatDescription(passive.description)}</div>
        ${passive.combination ? `<div class="tooltip-combination"><strong>조합법:</strong> ${combinationText}</div>` : ''}
    `;
    
    document.body.appendChild(tooltip);
    
    // tooltip 위치 조정 (화면 밖으로 나가지 않도록)
    const rect = element.getBoundingClientRect();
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
    
    // 위로 넘어가는 경우 아래로 표시
    if (top < margin) {
        top = rect.bottom + margin;
    }
    
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.transform = 'none';
}

// 설명 숨기기
function hideDescription(element, passive) {
    const tooltip = document.querySelector(`.passive-tooltip[data-passive-id="${passive.id}"]`);
    if (tooltip) {
        tooltip.remove();
    }
}

// 페이지 로드 시 실행
document.addEventListener('DOMContentLoaded', loadPassives);

