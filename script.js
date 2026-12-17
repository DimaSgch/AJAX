const DATA_URL = 'https://raw.githubusercontent.com/RFUNN/JSON_Data/main/climate.json';
const TARGET_ID = 22;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(String(value).replace(',', '.'));
    return Number.isFinite(number) ? number : value;
}

function findCity(data, id) {
    if (Array.isArray(data)) {
        const exact = data.find(item =>
            item && typeof item === 'object' &&
            (item.id == id || item.ID == id || item.city_id == id)
        );
        if (exact) return buildCityObject(exact);
    }
    return null;
}

function buildCityObject(cityObj) {
    const rows = [];
    const monthlyAvg = cityObj.monthlyAvg || cityObj.monthlyavg || cityObj.monthly_avg;

    if (Array.isArray(monthlyAvg)) {
        monthlyAvg.forEach((monthData, index) => {
            rows.push({
                month: MONTHS[index] || `Month ${index + 1}`,
                high: toNumber(monthData.high ?? monthData.High ?? monthData.max ?? monthData.tmax),
                low: toNumber(monthData.low ?? monthData.Low ?? monthData.min ?? monthData.tmin)
            });
        });
    } else if (monthlyAvg && typeof monthlyAvg === 'object') {
        MONTHS.forEach((month, index) => {
            const monthData = monthlyAvg[month] || monthlyAvg[month.toLowerCase()] || monthlyAvg[index];
            if (monthData) {
                rows.push({
                    month: month,
                    high: toNumber(monthData.high ?? monthData.High ?? monthData.max ?? monthData.tmax),
                    low: toNumber(monthData.low ?? monthData.Low ?? monthData.min ?? monthData.tmin)
                });
            }
        });
    }

    if (rows.length) {
        return {
            id: cityObj.id,
            city: cityObj.city ?? cityObj.City ?? cityObj.name ?? `City ${cityObj.id}`,
            rows: rows
        };
    }
    return null;
}

function renderTable(city) {
    const table = document.getElementById('climate-table');
    const title = document.getElementById('table-title');
    title.textContent = 'Temperature';

    let html = '<tr><th>Month</th><th>High</th><th>Low</th></tr>';
    city.rows.forEach(row => {
        html += `
      <tr>
        <td>${row.month}</td>
        <td>${row.high ?? ''}</td>
        <td>${row.low ?? ''}</td>
      </tr>
    `;
    });
    table.innerHTML = html;
}

function renderChart(city) {
    const canvas = document.getElementById('temperature-chart');
    const context = canvas.getContext('2d');

    // Считаем максимум по всем точкам и добавляем запас сверху (1 шаг сетки)
    const temps = city.rows
        .flatMap(row => [row.high, row.low])
        .filter(value => typeof value === 'number' && Number.isFinite(value));

    const maxTemp = temps.length ? Math.max(...temps) : 25;
    const stepSize = maxTemp <= 20 ? 2 : (maxTemp <= 40 ? 5 : 10);
    const suggestedMax = Math.ceil((maxTemp + stepSize) / stepSize) * stepSize;

    // Чёткий жирный шрифт для Chart.js (как в методичке)
    Chart.defaults.global.defaultFontStyle = 'bold';
    Chart.defaults.global.defaultFontFamily = '"Lato", Arial, sans-serif';
    Chart.defaults.global.defaultFontColor = '#000';
    Chart.defaults.global.defaultFontSize = 12;

    new Chart(context, {
        type: 'line',
        data: {
            labels: city.rows.map(row => row.month),
            datasets: [
                {
                    label: 'High',
                    data: city.rows.map(row => row.high),
                    borderColor: '#e53935',
                    backgroundColor: 'rgba(229, 57, 53, 0.1)',
                    borderWidth: 2.5,
                    pointRadius: 2.5,
                    pointBackgroundColor: '#e53935',
                    fill: false,
                    tension: 0.4
                },
                {
                    label: 'Low',
                    data: city.rows.map(row => row.low),
                    borderColor: '#1e88e5',
                    backgroundColor: 'rgba(30, 136, 229, 0.1)',
                    borderWidth: 2.5,
                    pointRadius: 2.5,
                    pointBackgroundColor: '#1e88e5',
                    fill: false,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: 15,
                    right: 15,
                    bottom: 5,
                    left: 5
                }
            },
            legend: {
                display: false
            },
            title: {
                display: true,
                text: `Temperature: ${city.city}`,
                fontSize: 16,
                fontStyle: 'bold',
                fontColor: '#000',
                padding: 10
            },
            scales: {
                yAxes: [{
                    ticks: {
                        beginAtZero: true,
                        stepSize: stepSize,
                        suggestedMax: suggestedMax,
                        fontStyle: 'bold',
                        fontColor: '#000',
                        callback: value => value
                    },
                    gridLines: {
                        color: 'rgba(0, 0, 0, 0.12)'
                    }
                }],
                xAxes: [{
                    ticks: {
                        fontStyle: 'bold',
                        fontColor: '#000'
                    },
                    gridLines: {
                        color: 'rgba(0, 0, 0, 0.12)'
                    }
                }]
            }
        }
    });
}

async function main() {
    try {
        const response = await fetch(DATA_URL);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        const city = findCity(data, TARGET_ID);
        if (!city) {
            throw new Error(`Не найдены данные для id=${TARGET_ID}`);
        }

        renderTable(city);
        renderChart(city);
    } catch (error) {
        console.error(error);
        const message = document.createElement('p');
        message.className = 'error';
        message.textContent = `Ошибка загрузки данных: ${error.message}`;
        document.body.appendChild(message);
    }
}

main();